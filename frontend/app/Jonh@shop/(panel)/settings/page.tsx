import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { type SignIn, SettingsManager } from "@/components/admin/settings-manager"
import { adminFetch } from "@/lib/backend"
import { adminHref } from "@/lib/admin-path"
import { getAdminSession } from "@/lib/admin-session"

export const metadata: Metadata = { title: "Settings" }

export default async function AdminSettingsPage() {
  const { account } = await getAdminSession()
  if (!account) redirect(adminHref("login"))
  const { signIns } = await adminFetch<{ signIns: SignIn[] }>("/api/admin/sign-ins")
  return <SettingsManager profile={account} signIns={signIns} />
}
