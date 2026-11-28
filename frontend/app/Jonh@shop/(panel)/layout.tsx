import { redirect } from "next/navigation"
import { AdminShell } from "@/components/admin/admin-shell"
import { adminHref } from "@/lib/admin-path"
import { adminFetch, BackendError } from "@/lib/backend"
import type { OrderStatus } from "@/lib/shop-types"

type Summary = { name: string; email: string; role: "ADMIN" | "STAFF"; unread: number; binned: number; orders: Record<OrderStatus, number> }

/** Signed-in admin pages: sidebar and work area. Everyone else goes to the sign-in page. */
export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  let summary: Summary
  try {
    summary = await adminFetch<Summary>("/api/admin/summary")
  } catch (error) {
    if (error instanceof BackendError && error.status === 401) redirect(adminHref("login"))
    throw error
  }
  return (
    <AdminShell role={summary.role} unread={summary.unread} orders={summary.orders} binned={summary.binned} name={summary.name} email={summary.email}>
      {children}
    </AdminShell>
  )
}
