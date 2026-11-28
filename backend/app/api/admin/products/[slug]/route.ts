import { denyUnlessAdmin } from "@/lib/admin-auth"
import { colourNames, directUploads, fail, failFrom, pageCopy, refreshSite, text } from "@/lib/admin-api"
import { parsePricing } from "@/lib/pricing"
import { deleteUploadedPhotos, type Uploaded, verifyUpload } from "@/lib/cloudinary"
import { db } from "@/lib/db"
import { setFeatured } from "@/lib/featured"
import { MIN_PHOTOS, PHOTOS_PER_WATCH } from "@/lib/catalog"

type Context = { params: Promise<{ slug: string }> }

/**
 * Edit a product (multipart form): collection, name, tagline, description, price, featured, keep (the
 * current photo URLs to keep, in order) and uploads (new photos uploaded to Cloudinary by the browser,
 * JSON [{ publicId, name }], added after them).
 */
export async function PATCH(request: Request, { params }: Context) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const { slug } = await params
  const uploaded: Uploaded[] = []
  let uploads: string[] = []
  try {
    const product = await db.product.findFirst({ where: { slug, deletedAt: null }, include: { images: true } })
    if (!product) return fail("Product not found.", 404)

    const form = await request.formData()
    const collection = text(form, "collection", 80)
    const name = text(form, "name", 80)
    const tagline = text(form, "tagline", 160)
    const description = text(form, "description", 2000)
    const pricing = parsePricing({ showPrice: form.get("showPrice") ?? "on", price: form.get("price"), salePrice: form.get("salePrice"), stock: form.get("stock") })
    const keepUrls = form.getAll("keep").map(String)
    const keep = keepUrls.flatMap((url) => product.images.filter((i) => i.url === url).slice(0, 1))
    const images = directUploads(form)
    uploads = images.map((i) => i.publicId)
    const reject = async (message: string) => (await deleteUploadedPhotos(uploads), fail(message))

    if (!(await db.collection.findFirst({ where: { id: collection, deletedAt: null } }))) return reject("Choose a collection.")
    if (!name || !tagline || !description) return reject("Fill in the title, short description and description.")
    if (!pricing.data) return reject(Object.values(pricing.errors ?? {})[0] ?? "Check the price.")
    if (keep.length + images.length < MIN_PHOTOS) return reject(`A product needs at least ${MIN_PHOTOS} photos (one per colour).`)
    if (keep.length + images.length > PHOTOS_PER_WATCH) return reject(`A product can have up to ${PHOTOS_PER_WATCH} photos.`)
    // Photos were uploaded straight to Cloudinary by the browser: each is checked there below.

    for (const image of images) uploaded.push(await verifyUpload(image.publicId, "image", image.name))
    const removed = product.images.filter((i) => !keep.includes(i))

    const colours = colourNames(form)
    const named = (position: number, current: string | null) => (colours.length ? colours[position] || null : current)
    await db.$transaction([
      db.productImage.deleteMany({ where: { id: { in: removed.map((i) => i.id) } } }),
      ...keep.map((image, position) => db.productImage.update({ where: { id: image.id }, data: { position, colourName: named(position, image.colourName) } })),
      db.product.update({
        where: { id: product.id },
        data: {
          name,
          tagline,
          description,
          ...pageCopy(form),
          collectionId: collection,
          ...pricing.data,
          images: {
            create: uploaded.map((u, i) => ({
              url: u.url,
              publicId: u.publicId,
              width: u.width,
              height: u.height,
              position: keep.length + i,
              colourName: named(keep.length + i, null),
            })),
          },
        },
      }),
    ])
    // Hero (Featured): only when it changes, so editing doesn't move it in the order.
    const wantFeatured = form.get("featured") === "on"
    const replaced = wantFeatured !== product.featured ? await setFeatured(product.id, wantFeatured) : []
    // Photos taken off the product: removed from Cloudinary unless an order still shows them.
    await deleteUploadedPhotos(removed.map((i) => i.publicId))
    refreshSite()
    return Response.json({ slug, replaced })
  } catch (error) {
    await deleteUploadedPhotos(uploads)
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
