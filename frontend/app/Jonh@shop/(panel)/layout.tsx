import { redirect } from "next/navigation"
import { AdminShell } from "@/components/admin/admin-shell"
import { adminAccount, isAdmin } from "@/lib/admin-auth"
import { adminHref } from "@/lib/admin-path"
import { db } from "@/lib/db"
import { orderStats } from "@/lib/orders"
import { binCount } from "@/lib/trash"

/** Signed-in admin pages: sidebar and work area. Everyone else goes to the sign-in page. */
export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) redirect(adminHref("login"))
  const [unread, stats, binned, account] = await Promise.all([
    db.message.count({ where: { read: false, deletedAt: null } }),
    orderStats(),
    binCount(),
    adminAccount(),
  ])
  const orders = { new: stats.new, pending: stats.pending, accepted: stats.accepted }
  return (
    <AdminShell unread={unread} orders={orders} binned={binned} name={account?.name ?? "Admin"}>
      {children}
    </AdminShell>
  )
}
