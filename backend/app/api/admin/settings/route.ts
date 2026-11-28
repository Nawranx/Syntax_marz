import { currentUser, hashPassword, passwordMatches, startSession } from "@/lib/admin-auth"
import { fail } from "@/lib/admin-api"
import { db } from "@/lib/db"
import { sendPasswordChanged } from "@/lib/mailer"
import { checkPassword } from "@/lib/password-health"

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD = 8

type Body = { name?: string; email?: string; currentPassword?: string; newPassword?: string; confirmPassword?: string }

async function me() {
  const user = await currentUser()
  return user && db.admin.findUnique({ where: { id: user.id } })
}

/** Your own name and email: { name, email, currentPassword } (the password is needed to change the email). */
export async function PATCH(request: Request) {
  const account = await me()
  if (!account) return fail("Please sign in to the admin.", 401)
  const { name = "", email = "", currentPassword = "" } = (await request.json().catch(() => ({}))) as Body
  const cleanName = name.trim().slice(0, 60)
  const cleanEmail = email.trim().toLowerCase().slice(0, 120)
  const errors: Record<string, string> = {}
  if (!cleanName) errors.name = "Enter your name."
  if (!EMAIL.test(cleanEmail)) errors.email = "Enter a valid email address."
  if (!errors.email && cleanEmail !== account.email) {
    if (!passwordMatches(account, currentPassword))
      errors.currentPassword = currentPassword ? "Your current password is not right." : "Enter your current password to change the email."
    else if (await db.admin.findUnique({ where: { email: cleanEmail } })) errors.email = "Someone already signs in with this email."
  }
  if (Object.keys(errors).length) return Response.json({ error: "Please check the highlighted fields.", errors }, { status: 400 })

  const updated = await db.admin.update({ where: { id: account.id }, data: { name: cleanName, email: cleanEmail } })
  await startSession(updated) // the session is tied to the email: keep this browser signed in
  return Response.json({ ok: true })
}

/** Change your password: { currentPassword, newPassword, confirmPassword }. Your other browsers are signed out. */
export async function POST(request: Request) {
  const account = await me()
  if (!account) return fail("Please sign in to the admin.", 401)
  const { currentPassword = "", newPassword = "", confirmPassword = "" } = (await request.json().catch(() => ({}))) as Body
  const errors: Record<string, string> = {}
  if (!passwordMatches(account, currentPassword)) errors.currentPassword = currentPassword ? "Your current password is not right." : "Enter your current password."
  if (newPassword.length < MIN_PASSWORD) errors.newPassword = `Use at least ${MIN_PASSWORD} characters.`
  else if (newPassword.length > 200) errors.newPassword = "Use at most 200 characters."
  else if (newPassword === currentPassword) errors.newPassword = "Choose a password different from the current one."
  if (!errors.newPassword && confirmPassword !== newPassword) errors.confirmPassword = "The passwords don't match."
  if (Object.keys(errors).length) {
    if (errors.currentPassword) await new Promise((r) => setTimeout(r, 600)) // slow down guessing
    return Response.json({ error: "Please check the highlighted fields.", errors }, { status: 400 })
  }
  const updated = await db.admin.update({ where: { id: account.id }, data: hashPassword(newPassword) })
  await startSession(updated)
  const health = await checkPassword(updated, newPassword, { afterChange: true }).catch(() => ({ weak: false, leaked: false }))
  await sendPasswordChanged(updated.email, updated.name)
  return Response.json({ ok: true, warnings: health })
}
