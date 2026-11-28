import type { Metadata } from "next"
import { OrdersManager } from "@/components/admin/orders-manager"
import { adminFetch } from "@/lib/backend"
import type { Order } from "@/lib/shop-types"

export const metadata: Metadata = { title: "Orders" }

type Stats = { total: number; new: number; pending: number; accepted: number; value: number }

export default async function AdminOrdersPage() {
  const { orders, stats } = await adminFetch<{ orders: Order[]; stats: Stats }>("/api/admin/orders")
  return <OrdersManager orders={orders} stats={stats} />
}
