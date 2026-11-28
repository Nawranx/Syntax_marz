import { denyUnlessAdmin } from "@/lib/admin-auth"
import { fail, failFrom, refreshSite } from "@/lib/admin-api"
import { listPolicies, POLICY_IDS } from "@/lib/content"
import { db } from "@/lib/db"

/** Privacy policy and Terms and conditions (admin and staff). */
export async function GET() {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  return Response.json({ policies: await listPolicies() })
}

/** Save one policy (admin and staff): { id: "privacy" | "terms", title, body }. */
export async function PATCH(request: Request) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  try {
    const raw = (await request.json().catch(() => ({}))) as { id?: string; title?: string; body?: string }
    const id = POLICY_IDS.find((p) => p === raw.id)
    if (!id) return fail("Unknown policy.", 404)
    const title = String(raw.title ?? "").trim().slice(0, 120)
    const body = String(raw.body ?? "").trim().slice(0, 30000)
    if (!title) return Response.json({ error: "Please check the highlighted fields.", errors: { title: "Enter a title." } }, { status: 400 })
    await db.policyPage.upsert({ where: { id }, update: { title, body }, create: { id, title, body } })
    refreshSite()
    return Response.json({ ok: true })
  } catch (error) {
    return failFrom(error)
  }
}
