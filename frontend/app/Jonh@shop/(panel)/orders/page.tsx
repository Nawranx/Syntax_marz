import type { Metadata } from "next"
import { OrdersManager } from "@/components/admin/orders-manager"
import { listOrders, orderStats } from "@/lib/orders"

export const metadata: Metadata = { title: "Orders" }

export default async function AdminOrdersPage() {
  const [orders, stats] = await Promise.all([listOrders(), orderStats()])
  return <OrdersManager orders={orders} stats={stats} />
}
