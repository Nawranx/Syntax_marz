import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { SettingsManager } from "@/components/admin/settings-manager"
import { adminAccount } from "@/lib/admin-auth"
import { adminHref } from "@/lib/admin-path"

export const metadata: Metadata = { title: "Settings" }

export default async function AdminSettingsPage() {
  const account = await adminAccount()
  if (!account) redirect(adminHref("login"))
  const { name, email, passwordSource, passwordUpdatedAt } = account
  return <SettingsManager profile={{ name, email, passwordSource, passwordUpdatedAt }} />
}
