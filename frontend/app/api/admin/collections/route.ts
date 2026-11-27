import { denyUnlessAdmin } from "@/lib/admin-auth"
import { fail, failFrom, refreshSite } from "@/lib/admin-api"
import { slugify } from "@/lib/catalog-shared"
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

/** Move an empty collection created in the admin to the recycle bin: ?id=<collection id>. */
export async function DELETE(request: Request) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const id = new URL(request.url).searchParams.get("id") ?? ""
  const collection = await db.collection.findFirst({
    where: { id, deletedAt: null },
    include: { _count: { select: { products: { where: { deletedAt: null } } } } },
  })
  if (!collection || collection.builtIn) return fail("Only collections created in the admin can be deleted.")
  if (collection._count.products) return fail("Move or delete the products in this collection first.")
  await db.collection.update({ where: { id }, data: { deletedAt: new Date() } })
  refreshSite()
  return Response.json({ ok: true })
}
