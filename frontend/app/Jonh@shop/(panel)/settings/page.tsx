import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { SettingsManager } from "@/components/admin/settings-manager"
import { adminHref } from "@/lib/admin-path"
import { getAdminSession } from "@/lib/admin-session"

export const metadata: Metadata = { title: "Settings" }

export default async function AdminSettingsPage() {
  const { account } = await getAdminSession()
  if (!account) redirect(adminHref("login"))
  return <SettingsManager profile={account} />
}
