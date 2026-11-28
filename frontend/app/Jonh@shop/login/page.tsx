import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { LoginForm } from "@/components/admin/login-form"
import { adminHref } from "@/lib/admin-path"
import { getAdminSession } from "@/lib/admin-session"

export const metadata: Metadata = { title: "Sign in" }

export default async function AdminLoginPage() {
  const { account, configured } = await getAdminSession()
  if (account) redirect(adminHref())
  return <LoginForm configured={configured} />
}
