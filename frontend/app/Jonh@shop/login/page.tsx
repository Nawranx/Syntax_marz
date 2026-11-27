import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { LoginForm } from "@/components/admin/login-form"
import { adminConfigured, isAdmin } from "@/lib/admin-auth"
import { adminHref } from "@/lib/admin-path"

export const metadata: Metadata = { title: "Sign in" }

export default async function AdminLoginPage() {
  if (await isAdmin()) redirect(adminHref())
  return <LoginForm configured={await adminConfigured()} />
}
