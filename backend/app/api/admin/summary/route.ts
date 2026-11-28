import { currentUser } from "@/lib/admin-auth"
import { fail, failFrom } from "@/lib/admin-api"
import { db } from "@/lib/db"
import { orderStats } from "@/lib/orders"
import { binCount } from "@/lib/trash"

/** For the sidebar on every page: who is signed in (name, role), unread messages, orders per status, recycle bin. */
export async function GET() {
  const user = await currentUser()
  if (!user) return fail("Please sign in to the admin.", 401)
  try {
    const [unread, stats, binned] = await Promise.all([db.message.count({ where: { read: false, deletedAt: null } }), orderStats(), binCount()])
    return Response.json({
      name: user.name,
      email: user.email,
      role: user.role,
      unread,
      binned,
      orders: { new: stats.new, pending: stats.pending, accepted: stats.accepted },
    })
  } catch (error) {
    return failFrom(error)
  }
}
