import { denyUnlessAdmin } from "@/lib/admin-auth"
import { fail, refreshSite } from "@/lib/admin-api"
import { db } from "@/lib/db"

/** Move several products to the recycle bin at once (admin and staff): { slugs }. */
export async function POST(request: Request) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const { slugs } = (await request.json().catch(() => ({}))) as { slugs?: unknown }
  const list = Array.isArray(slugs) ? slugs.filter((s): s is string => typeof s === "string").slice(0, 500) : []
  if (!list.length) return fail("Select at least one product.")
  const { count } = await db.product.updateMany({ where: { slug: { in: list }, deletedAt: null }, data: { deletedAt: new Date(), featured: false, featuredAt: null } })
  if (count) refreshSite()
  return Response.json({ moved: count })
}
