import { denyUnlessAdmin } from "@/lib/admin-auth"
import { failFrom } from "@/lib/admin-api"
import { listOrders, orderStats } from "@/lib/orders"

/** All orders (newest first, recycle bin left out) with the overview statistics. */
export async function GET() {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  try {
    const [orders, stats] = await Promise.all([listOrders(), orderStats()])
    return Response.json({ orders, stats })
  } catch (error) {
    return failFrom(error)
  }
}
