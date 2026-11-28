import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { type DashboardUser, UsersManager } from "@/components/admin/users-manager"
import { adminHref } from "@/lib/admin-path"
import { getAdminSession } from "@/lib/admin-session"
import { adminFetch } from "@/lib/backend"

export const metadata: Metadata = { title: "Users" }

/** Users: admins only (staff are sent back to the overview). */
export default async function AdminUsersPage() {
  const { account } = await getAdminSession()
  if (account?.role !== "ADMIN") redirect(adminHref())
  const { users } = await adminFetch<{ users: DashboardUser[] }>("/api/admin/users")
  return <UsersManager users={users} />
}
