import { denyUnlessAdmin } from "@/lib/admin-auth"
import { fail, refreshSite } from "@/lib/admin-api"
import { db } from "@/lib/db"
import { roundMoney } from "@/lib/money"

const MAX_PRICE = 1_000_000

/** Set a product's price: { slug, price } (0 or empty removes it: "Price on request"). */
export async function PATCH(request: Request) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const { slug = "", price } = (await request.json().catch(() => ({}))) as { slug?: string; price?: number | string | null }
  const value = price === null || price === "" || price === undefined ? 0 : Number(price)
  if (!Number.isFinite(value) || value < 0 || value > MAX_PRICE) return fail("Enter a price between 0 and 1,000,000.")
  const { count } = await db.product.updateMany({ where: { slug, deletedAt: null }, data: { price: value > 0 ? roundMoney(value) : null } })
  if (!count) return fail("Unknown product.", 404)
  refreshSite()
  return Response.json({ ok: true })
}
