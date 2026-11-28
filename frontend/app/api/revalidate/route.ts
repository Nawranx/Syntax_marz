import { timingSafeEqual } from "node:crypto"
import { revalidatePath, revalidateTag } from "next/cache"
import { SHOP_TAG } from "@/lib/backend"

function same(a: string, b: string) {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

/**
 * Called by the backend after every change (header x-revalidate-secret = REVALIDATE_SECRET): the shop's
 * cached data and pages are refreshed so visitors see the change right away.
 */
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET?.trim() || ""
  const given = request.headers.get("x-revalidate-secret") ?? ""
  if (!secret || !same(given, secret)) return Response.json({ error: "Not allowed." }, { status: 401 })
  revalidateTag(SHOP_TAG, { expire: 0 })
  revalidatePath("/", "layout")
  return Response.json({ ok: true })
}
