import { denyUnlessAdmin } from "@/lib/admin-auth"
import { fail, failFrom, refreshSite } from "@/lib/admin-api"
import { slugify } from "@/lib/catalog"
import { db } from "@/lib/db"

/** Create a collection: { label, tagline }. */
export async function POST(request: Request) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  try {
    const { label = "", tagline = "" } = (await request.json().catch(() => ({}))) as { label?: string; tagline?: string }
    const name = label.trim().slice(0, 60)
    if (!name) return fail("Give the collection a name.")
    const id = slugify(name)
    if (!id) return fail("Use letters or numbers in the collection name.")
    const existing = await db.collection.findUnique({ where: { id } })
    if (existing?.deletedAt) return fail(`A collection called "${existing.label}" is in the recycle bin: restore it instead.`)
    if (existing) return fail(`A collection called "${name}" already exists.`)
    const last = await db.collection.aggregate({ _max: { position: true } })
    const created = await db.collection.create({
      data: { id, label: name, tagline: tagline.trim().slice(0, 120) || `The ${name} collection`, position: (last._max.position ?? 0) + 1 },
    })
    refreshSite()
    return Response.json({ collection: { id: created.id, label: created.label, tagline: created.tagline } })
  } catch (error) {
    return failFrom(error)
  }
}

/**
 * Move a collection to the recycle bin (admin and staff): ?id=<collection id>. A collection that still has
 * products needs &withProducts=1: its products go to the bin with it (restoring the collection brings them
 * back). Without it, the answer says how many products it has.
 */
export async function DELETE(request: Request) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const params = new URL(request.url).searchParams
  const id = params.get("id") ?? ""
  const collection = await db.collection.findFirst({ where: { id, deletedAt: null } })
  if (!collection) return fail("Collection not found.", 404)
  const products = await db.product.count({ where: { collectionId: id, deletedAt: null } })
  if (products && params.get("withProducts") !== "1")
    return Response.json({ error: `The ${collection.label} collection has ${products} ${products === 1 ? "product" : "products"}.`, products }, { status: 409 })
  // One moment for both, so the bin knows these products went with the collection.
  const now = new Date()
  await db.$transaction([
    db.product.updateMany({ where: { collectionId: id, deletedAt: null }, data: { deletedAt: now, featured: false, featuredAt: null } }),
    db.collection.update({ where: { id }, data: { deletedAt: now } }),
  ])
  refreshSite()
  return Response.json({ ok: true, products })
}
