import { denyUnlessAdmin } from "@/lib/admin-auth"
import { fail, refreshSite } from "@/lib/admin-api"
import { db } from "@/lib/db"

/** Feature a product on the home page and menu, or stop featuring it: { slug, featured }. */
export async function PATCH(request: Request) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const { slug = "", featured } = (await request.json().catch(() => ({}))) as { slug?: string; featured?: boolean }
  const { count } = await db.product.updateMany({ where: { slug, deletedAt: null }, data: { featured: Boolean(featured) } })
  if (!count) return fail("Unknown product.", 404)
  refreshSite()
  return Response.json({ ok: true })
}
