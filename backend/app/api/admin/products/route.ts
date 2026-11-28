import { denyUnlessAdmin } from "@/lib/admin-auth"
import { colourNames, directUploads, fail, failFrom, pageCopy, refreshSite, text } from "@/lib/admin-api"
import { parsePricing } from "@/lib/pricing"
import { slugify } from "@/lib/catalog"
import { deleteUploadedPhotos, type Uploaded, verifyUpload } from "@/lib/cloudinary"
import { db } from "@/lib/db"
import { setFeatured } from "@/lib/featured"
import { MIN_PHOTOS, PHOTOS_PER_WATCH } from "@/lib/catalog"

/**
 * Add a product (multipart form): collection, name, tagline, description, price, featured ("on": Hero, at
 * most 3, the oldest is replaced), product page copy (headline, intro, story, craftHeading, craftText, spec),
 * colours (JSON names per photo) and
 * images (1–6 photos, uploaded to Cloudinary by the browser: JSON
 * [{ publicId, name }] in the "uploads" field).
 */
export async function POST(request: Request) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const uploaded: Uploaded[] = []
  let uploads: string[] = []
  try {
    const form = await request.formData()
    const collection = text(form, "collection", 80)
    const name = text(form, "name", 80)
    const tagline = text(form, "tagline", 160)
    const description = text(form, "description", 2000)
    const pricing = parsePricing({ showPrice: form.get("showPrice") ?? "on", price: form.get("price"), salePrice: form.get("salePrice"), stock: form.get("stock") })
    const images = directUploads(form)
    uploads = images.map((i) => i.publicId)
    const reject = async (message: string) => (await deleteUploadedPhotos(uploads), fail(message))

    if (!(await db.collection.findFirst({ where: { id: collection, deletedAt: null } }))) return reject("Choose a collection.")
    if (!name) return reject("Give the product a title.")
    if (!tagline) return reject("Add a short description.")
    if (!description) return reject("Add a description.")
    if (!pricing.data) return reject(Object.values(pricing.errors ?? {})[0] ?? "Check the price.")
    if (images.length < MIN_PHOTOS) return reject(`Add at least ${MIN_PHOTOS} photos (one per colour).`)
    if (images.length > PHOTOS_PER_WATCH) return reject(`Add up to ${PHOTOS_PER_WATCH} photos.`)
    // Photos were uploaded straight to Cloudinary by the browser: each is checked there below.

    // Unique address, also among products in the recycle bin.
    const base = slugify(name) || "watch"
    let slug = base
    for (let n = 2; await db.product.findUnique({ where: { slug }, select: { id: true } }); n++) slug = `${base}-${n}`

    for (const image of images) uploaded.push(await verifyUpload(image.publicId, "image", image.name))
    const last = await db.product.aggregate({ _max: { position: true } })

    const colours = colourNames(form)
    const created = await db.product.create({
      data: {
        slug,
        name,
        tagline,
        description,
        ...pageCopy(form),
        collectionId: collection,
        ...pricing.data,
        position: (last._max.position ?? 0) + 1,
        images: {
          create: uploaded.map((u, i) => ({ url: u.url, publicId: u.publicId, width: u.width, height: u.height, position: i, colourName: colours[i] || null })),
        },
      },
    })
    const replaced = form.get("featured") === "on" ? await setFeatured(created.id, true) : []
    refreshSite()
    return Response.json({ slug, replaced })
  } catch (error) {
    await deleteUploadedPhotos(uploads)
    return failFrom(error)
  }
}
