import { denyUnlessAdmin } from "@/lib/admin-auth"
import { fail, refreshSite } from "@/lib/admin-api"
import { db } from "@/lib/db"
import { STATUS_FROM_DB, STATUS_TO_DB } from "@/lib/orders"
import type { OrderStatus } from "@/lib/shop-types"

type Context = { params: Promise<{ id: string }> }

/** Allowed moves: New → Pending → Accepted. */
const NEXT: Record<OrderStatus, OrderStatus | null> = { new: "pending", pending: "accepted", accepted: null }

/** Move an order on: { status: "pending" | "accepted" }. */
export async function PATCH(request: Request, { params }: Context) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const { id } = await params
  const { status } = (await request.json().catch(() => ({}))) as { status?: OrderStatus }
  const order = await db.order.findFirst({ where: { id, deletedAt: null }, select: { status: true } })
  if (!order) return fail("Order not found.", 404)
  const current = STATUS_FROM_DB[order.status]
  if (!status || NEXT[current] !== status) return fail(`An order that is ${current} can't be moved to ${status}.`, 409)
  // Only if nobody changed it meanwhile.
  const { count } = await db.order.updateMany({ where: { id, status: order.status, deletedAt: null }, data: { status: STATUS_TO_DB[status] } })
  if (!count) return fail("This order was just changed. Refresh and try again.", 409)
  refreshSite()
  return Response.json({ ok: true })
}

/** Move an order to the recycle bin. */
export async function DELETE(_request: Request, { params }: Context) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const { id } = await params
  const { count } = await db.order.updateMany({ where: { id, deletedAt: null }, data: { deletedAt: new Date() } })
  if (!count) return fail("Order not found.", 404)
  refreshSite()
  return Response.json({ ok: true })
}
