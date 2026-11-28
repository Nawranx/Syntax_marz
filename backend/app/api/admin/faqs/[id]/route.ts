import { denyUnlessAdmin } from "@/lib/admin-auth"
import { fail, failFrom, refreshSite } from "@/lib/admin-api"
import { db } from "@/lib/db"

type Context = { params: Promise<{ id: string }> }

/**
 * Edit an FAQ (admin and staff): { question, answer }, or move it: { move: "up" | "down" } (swaps it with
 * its neighbour).
 */
export async function PATCH(request: Request, { params }: Context) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  try {
    const { id } = await params
    const faq = await db.faq.findFirst({ where: { id, deletedAt: null } })
    if (!faq) return fail("FAQ not found.", 404)
    const body = (await request.json().catch(() => ({}))) as { question?: string; answer?: string; move?: string }

    if (body.move === "up" || body.move === "down") {
      const all = await db.faq.findMany({ where: { deletedAt: null }, orderBy: [{ position: "asc" }, { createdAt: "asc" }], select: { id: true } })
      const from = all.findIndex((f) => f.id === id)
      const to = body.move === "up" ? from - 1 : from + 1
      if (to < 0 || to >= all.length) return Response.json({ ok: true })
      ;[all[from], all[to]] = [all[to], all[from]]
      await db.$transaction(all.map((f, position) => db.faq.update({ where: { id: f.id }, data: { position } })))
      refreshSite()
      return Response.json({ ok: true })
    }

    const question = String(body.question ?? "").trim().slice(0, 200)
    const answer = String(body.answer ?? "").trim().slice(0, 4000)
    const errors: Record<string, string> = {}
    if (!question) errors.question = "Enter the question (title)."
    if (!answer) errors.answer = "Enter the answer."
    if (Object.keys(errors).length) return Response.json({ error: "Please check the highlighted fields.", errors }, { status: 400 })
    await db.faq.update({ where: { id }, data: { question, answer } })
    refreshSite()
    return Response.json({ ok: true })
  } catch (error) {
    return failFrom(error)
  }
}

/** Move an FAQ to the recycle bin (admin and staff; only an admin can restore it). */
export async function DELETE(_request: Request, { params }: Context) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const { id } = await params
  const { count } = await db.faq.updateMany({ where: { id, deletedAt: null }, data: { deletedAt: new Date() } })
  if (!count) return fail("FAQ not found.", 404)
  refreshSite()
  return Response.json({ ok: true })
}
