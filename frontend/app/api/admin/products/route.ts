import { denyUnlessAdmin } from "@/lib/admin-auth"
import { fail, failFrom, files, priceField, refreshSite, text } from "@/lib/admin-api"
import { slugify } from "@/lib/catalog-shared"
import { checkFile, deleteUnusedFiles, type Uploaded, uploadFile } from "@/lib/cloudinary"
import { db } from "@/lib/db"
import { roundMoney } from "@/lib/money"
import { PHOTOS_PER_WATCH } from "@/lib/watches"

/**
 * Add a product (multipart form): collection, name, tagline, description, price, featured ("on") and
 * images (1–6 photos, uploaded to Cloudinary).
 */
export async function POST(request: Request) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const uploaded: Uploaded[] = []
  try {
    const form = await request.formData()
    const collection = text(form, "collection", 80)
    const name = text(form, "name", 80)
    const tagline = text(form, "tagline", 160)
    const description = text(form, "description", 2000)
    const price = priceField(form)
    const images = files(form, "images")

    if (!(await db.collection.findFirst({ where: { id: collection, deletedAt: null } }))) return fail("Choose a collection.")
    if (!name) return fail("Give the product a title.")
    if (!tagline) return fail("Add a short description.")
    if (!description) return fail("Add a description.")
    if (Number.isNaN(price)) return fail("Enter a price between 0 and 1,000,000.")
    if (!images.length) return fail("Add at least one photo.")
    if (images.length > PHOTOS_PER_WATCH) return fail(`Add up to ${PHOTOS_PER_WATCH} photos.`)
    images.forEach((image) => checkFile(image, "image")) // all checked before anything is uploaded

    // Unique address, also among products in the recycle bin.
    const base = slugify(name) || "watch"
    let slug = base
    for (let n = 2; await db.product.findUnique({ where: { slug }, select: { id: true } }); n++) slug = `${base}-${n}`

    for (const image of images) uploaded.push(await uploadFile(image, "image", "products"))
    const last = await db.product.aggregate({ _max: { position: true } })

    await db.product.create({
      data: {
        slug,
        name,
        tagline,
        description,
        collectionId: collection,
        price: price > 0 ? roundMoney(price) : null,
        featured: form.get("featured") === "on",
        position: (last._max.position ?? 0) + 1,
        images: {
          create: uploaded.map((u, i) => ({ url: u.url, publicId: u.publicId, width: u.width, height: u.height, position: i })),
        },
      },
    })
    refreshSite()
    return Response.json({ slug })
  } catch (error) {
    await deleteUnusedFiles(uploaded.map((u) => u.publicId))
    return failFrom(error)
  }
}
