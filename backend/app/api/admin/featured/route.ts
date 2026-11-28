import { denyUnlessAdmin } from "@/lib/admin-auth"
import { fail, refreshSite } from "@/lib/admin-api"
import { db } from "@/lib/db"
import { MAX_FEATURED, setFeatured } from "@/lib/featured"

/**
 * Hero (Featured) on or off: { slug, featured }. At most 3 products are featured: featuring another replaces
 * the one featured longest ago (its name comes back in `replaced`).
 */
export async function PATCH(request: Request) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const { slug = "", featured } = (await request.json().catch(() => ({}))) as { slug?: string; featured?: boolean }
  const product = await db.product.findFirst({ where: { slug, deletedAt: null }, select: { id: true } })
  if (!product) return fail("Unknown product.", 404)
  const replaced = await setFeatured(product.id, Boolean(featured))
  refreshSite()
  return Response.json({ ok: true, replaced, max: MAX_FEATURED })
}
