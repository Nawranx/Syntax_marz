import { denyUnlessAdmin } from "@/lib/admin-auth"
import { fail, failFrom, files, priceField, refreshSite, text } from "@/lib/admin-api"
import { checkFile, deleteUnusedFiles, type Uploaded, uploadFile } from "@/lib/cloudinary"
import { db } from "@/lib/db"
import { roundMoney } from "@/lib/money"
import { PHOTOS_PER_WATCH } from "@/lib/watches"

type Context = { params: Promise<{ slug: string }> }

/**
 * Edit a product (multipart form): collection, name, tagline, description, price, featured, keep (the
 * current photo URLs to keep, in order) and images (new photos, added after them).
 */
export async function PATCH(request: Request, { params }: Context) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const { slug } = await params
  const uploaded: Uploaded[] = []
  try {
    const product = await db.product.findFirst({ where: { slug, deletedAt: null }, include: { images: true } })
    if (!product) return fail("Product not found.", 404)

    const form = await request.formData()
    const collection = text(form, "collection", 80)
    const name = text(form, "name", 80)
    const tagline = text(form, "tagline", 160)
    const description = text(form, "description", 2000)
    const price = priceField(form)
    const keepUrls = form.getAll("keep").map(String)
    const keep = keepUrls.flatMap((url) => product.images.filter((i) => i.url === url).slice(0, 1))
    const images = files(form, "images")

    if (!(await db.collection.findFirst({ where: { id: collection, deletedAt: null } }))) return fail("Choose a collection.")
    if (!name || !tagline || !description) return fail("Fill in the title, short description and description.")
    if (Number.isNaN(price)) return fail("Enter a price between 0 and 1,000,000.")
    if (!keep.length && !images.length) return fail("Keep or add at least one photo.")
    if (keep.length + images.length > PHOTOS_PER_WATCH) return fail(`A product can have up to ${PHOTOS_PER_WATCH} photos.`)
    images.forEach((image) => checkFile(image, "image"))

    for (const image of images) uploaded.push(await uploadFile(image, "image", "products"))
    const removed = product.images.filter((i) => !keep.includes(i))

    await db.$transaction([
      db.productImage.deleteMany({ where: { id: { in: removed.map((i) => i.id) } } }),
      ...keep.map((image, position) => db.productImage.update({ where: { id: image.id }, data: { position } })),
      db.product.update({
        where: { id: product.id },
        data: {
          name,
          tagline,
          description,
          collectionId: collection,
          price: price > 0 ? roundMoney(price) : null,
          featured: form.get("featured") === "on",
          images: {
            create: uploaded.map((u, i) => ({ url: u.url, publicId: u.publicId, width: u.width, height: u.height, position: keep.length + i })),
          },
        },
      }),
    ])
    // Photos taken off the product: removed from Cloudinary unless an order still shows them.
    await deleteUnusedFiles(removed.map((i) => i.publicId))
    refreshSite()
    return Response.json({ slug })
  } catch (error) {
    await deleteUnusedFiles(uploaded.map((u) => u.publicId))
    return failFrom(error)
  }
}

/** Move a product to the recycle bin (soft delete): it leaves the shop but can be restored. */
export async function DELETE(_request: Request, { params }: Context) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const { slug } = await params
  const { count } = await db.product.updateMany({ where: { slug, deletedAt: null }, data: { deletedAt: new Date() } })
  if (!count) return fail("Product not found.", 404)
  refreshSite()
  return Response.json({ ok: true })
}
