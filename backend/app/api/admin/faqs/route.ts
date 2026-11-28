import { denyUnlessAdmin } from "@/lib/admin-auth"
import { failFrom, refreshSite } from "@/lib/admin-api"
import { listFaqs } from "@/lib/content"
import { db } from "@/lib/db"

/** FAQs in order (admin and staff). */
export async function GET() {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  return Response.json({ faqs: await listFaqs() })
}

/** Add an FAQ (admin and staff): { question, answer }. It goes at the end. */
export async function POST(request: Request) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  try {
    const body = (await request.json().catch(() => ({}))) as { question?: string; answer?: string }
    const question = String(body.question ?? "").trim().slice(0, 200)
    const answer = String(body.answer ?? "").trim().slice(0, 4000)
    const errors: Record<string, string> = {}
    if (!question) errors.question = "Enter the question (title)."
    if (!answer) errors.answer = "Enter the answer."
    if (Object.keys(errors).length) return Response.json({ error: "Please check the highlighted fields.", errors }, { status: 400 })
    const last = await db.faq.aggregate({ _max: { position: true } })
    const faq = await db.faq.create({ data: { question, answer, position: (last._max.position ?? 0) + 1 } })
    refreshSite()
    return Response.json({ faq: { id: faq.id } })
  } catch (error) {
    return failFrom(error)
  }
}
