import { denyUnlessAdmin } from "@/lib/admin-auth"
import { failFrom } from "@/lib/admin-api"
import { db } from "@/lib/db"
import { listOrders, orderStats } from "@/lib/orders"

/** Admin overview: order statistics, the latest orders and messages, message counts. */
export async function GET() {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  try {
    const [stats, orders, messages, messageCount, unread] = await Promise.all([
      orderStats(),
      listOrders(5),
      db.message.findMany({ where: { deletedAt: null }, orderBy: { createdAt: "desc" }, take: 5 }),
      db.message.count({ where: { deletedAt: null } }),
      db.message.count({ where: { deletedAt: null, read: false } }),
    ])
    return Response.json({
      stats,
      orders,
      messages: messages.map((m) => ({ id: m.id, name: m.name, email: m.email, message: m.message, read: m.read, createdAt: m.createdAt.toISOString() })),
      messageCount,
      unread,
    })
  } catch (error) {
    return failFrom(error)
  }
}
