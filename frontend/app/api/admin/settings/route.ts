import { adminAccount, denyUnlessAdmin, hashPassword, startSession } from "@/lib/admin-auth"
import { fail } from "@/lib/admin-api"
import { db } from "@/lib/db"

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD = 8

type Body = { name?: string; email?: string; currentPassword?: string; newPassword?: string; confirmPassword?: string }

/** Change the admin name and email: { name, email, currentPassword } (the password is needed to change the email). */
export async function PATCH(request: Request) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const account = await adminAccount()
  if (!account) return fail("The admin is not set up.", 503)
  const { name = "", email = "", currentPassword = "" } = (await request.json().catch(() => ({}))) as Body
  const cleanName = name.trim().slice(0, 60)
  const cleanEmail = email.trim().toLowerCase().slice(0, 120)
  const errors: Record<string, string> = {}
  if (!cleanName) errors.name = "Enter your name."
  if (!EMAIL.test(cleanEmail)) errors.email = "Enter a valid email address."
  if (!errors.email && cleanEmail !== account.email && !account.check(currentPassword))
    errors.currentPassword = currentPassword ? "Your current password is not right." : "Enter your current password to change the email."
  if (Object.keys(errors).length) return Response.json({ error: "Please check the highlighted fields.", errors }, { status: 400 })

  if (!account.id) return fail("Set up the database first: run `bun run db:seed` in the frontend folder.", 409)
  await db.admin.update({ where: { id: account.id }, data: { name: cleanName, email: cleanEmail } })
  await startSession() // the session is tied to the email: keep this browser signed in
  return Response.json({ ok: true })
}

/** Change the password: { currentPassword, newPassword, confirmPassword }. Other browsers are signed out. */
export async function POST(request: Request) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const account = await adminAccount()
  if (!account) return fail("The admin is not set up.", 503)
  const { currentPassword = "", newPassword = "", confirmPassword = "" } = (await request.json().catch(() => ({}))) as Body
  const errors: Record<string, string> = {}
  if (!account.check(currentPassword)) errors.currentPassword = currentPassword ? "Your current password is not right." : "Enter your current password."
  if (newPassword.length < MIN_PASSWORD) errors.newPassword = `Use at least ${MIN_PASSWORD} characters.`
  else if (newPassword.length > 200) errors.newPassword = "Use at most 200 characters."
  else if (newPassword === currentPassword) errors.newPassword = "Choose a password different from the current one."
  if (!errors.newPassword && confirmPassword !== newPassword) errors.confirmPassword = "The passwords don't match."
  if (Object.keys(errors).length) {
    if (errors.currentPassword) await new Promise((r) => setTimeout(r, 600)) // slow down guessing
    return Response.json({ error: "Please check the highlighted fields.", errors }, { status: 400 })
  }

  const hashed = hashPassword(newPassword)
  if (account.id) await db.admin.update({ where: { id: account.id }, data: hashed })
  else await db.admin.create({ data: { name: account.name, email: account.email, ...hashed } })
  await startSession()
  return Response.json({ ok: true })
}
