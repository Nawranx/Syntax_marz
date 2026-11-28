import { denyUnlessAdmin } from "@/lib/admin-auth"
import { fail, refreshSite } from "@/lib/admin-api"
import { db } from "@/lib/db"

type Context = { params: Promise<{ id: string }> }

/** Mark a message read or unread: { read }. */
export async function PATCH(request: Request, { params }: Context) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const { id } = await params
  const { read } = (await request.json().catch(() => ({}))) as { read?: boolean }
  const { count } = await db.message.updateMany({ where: { id, deletedAt: null }, data: { read: Boolean(read) } })
  if (!count) return fail("Message not found.", 404)
  refreshSite()
  return Response.json({ ok: true })
}

/** Move a message to the recycle bin. */
export async function DELETE(_request: Request, { params }: Context) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const { id } = await params
  const { count } = await db.message.updateMany({ where: { id, deletedAt: null }, data: { deletedAt: new Date() } })
  if (!count) return fail("Message not found.", 404)
  refreshSite()
  return Response.json({ ok: true })
}
