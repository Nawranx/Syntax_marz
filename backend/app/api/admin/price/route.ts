import { denyUnlessAdmin } from "@/lib/admin-auth"
import { fail, refreshSite } from "@/lib/admin-api"
import { db } from "@/lib/db"
import { parsePricing } from "@/lib/pricing"

/**
 * Price and stock of a product: { slug, showPrice, price, salePrice, stock }. Show price off hides the price
 * (ordered by asking on WhatsApp); a discount price lower than the price shows as "-N%"; empty stock = not tracked.
 */
export async function PATCH(request: Request) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const body = (await request.json().catch(() => ({}))) as { slug?: string; showPrice?: boolean; price?: unknown; salePrice?: unknown; stock?: unknown }
  const { data, errors } = parsePricing(body)
  if (!data) return Response.json({ error: "Please check the highlighted fields.", errors }, { status: 400 })
  const { count } = await db.product.updateMany({ where: { slug: body.slug ?? "", deletedAt: null }, data })
  if (!count) return fail("Unknown product.", 404)
  refreshSite()
  return Response.json({ ok: true })
}
