import { timingSafeEqual } from "node:crypto"
import { hashPassword } from "@/lib/admin-auth"
import { failFrom } from "@/lib/admin-api"
import { db } from "@/lib/db"
import { sendPasswordChanged } from "@/lib/mailer"
import { checkPassword } from "@/lib/password-health"
import { hashCode } from "@/lib/reset-code"

const MAX_ATTEMPTS = 5
const MIN_PASSWORD = 8

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

/**
 * Forgot password, step 2: { email, code, newPassword, confirmPassword }. With the right code (not expired,
 * not used, fewer than 5 wrong tries) the password is changed, every session of that account ends, and a
 * "password changed" email goes out. Then the person signs in again.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as { email?: string; code?: string; newPassword?: string; confirmPassword?: string }
    const email = String(body.email ?? "").trim().toLowerCase()
    const code = String(body.code ?? "").replace(/\D/g, "")
    const newPassword = String(body.newPassword ?? "")
    const errors: Record<string, string> = {}
    if (newPassword.length < MIN_PASSWORD) errors.newPassword = `Use at least ${MIN_PASSWORD} characters.`
    else if (newPassword.length > 200) errors.newPassword = "Use at most 200 characters."
    else if (String(body.confirmPassword ?? "") !== newPassword) errors.confirmPassword = "The passwords don't match."
    if (code.length !== 6) errors.code = "Enter the 6-digit code from the email."
    if (Object.keys(errors).length) return Response.json({ error: "Please check the highlighted fields.", errors }, { status: 400 })

    const user = await db.admin.findUnique({ where: { email } })
    const reset = user
      ? await db.passwordResetCode.findFirst({ where: { adminId: user.id, usedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } })
      : null
    if (!user || !reset || reset.attempts >= MAX_ATTEMPTS) {
      await new Promise((r) => setTimeout(r, 600))
      return Response.json({ error: "This code has expired. Please ask for a new one.", errors: { code: "This code has expired. Ask for a new one." } }, { status: 400 })
    }
    if (!same(hashCode(code), reset.codeHash)) {
      await db.passwordResetCode.update({ where: { id: reset.id }, data: { attempts: { increment: 1 } } })
      await new Promise((r) => setTimeout(r, 600))
      const left = MAX_ATTEMPTS - reset.attempts - 1
      return Response.json(
        { error: "Please check the highlighted fields.", errors: { code: left > 0 ? `That code isn't right. ${left} ${left === 1 ? "try" : "tries"} left.` : "Too many tries. Ask for a new code." } },
        { status: 400 },
      )
    }

    // New password: the hash changes, so every existing session of this account ends.
    await db.$transaction([
      db.admin.update({ where: { id: user.id }, data: hashPassword(newPassword) }),
      db.passwordResetCode.updateMany({ where: { adminId: user.id, usedAt: null }, data: { usedAt: new Date() } }),
    ])
    await checkPassword(user, newPassword, { afterChange: true }).catch(() => null)
    await sendPasswordChanged(user.email, user.name)
    return Response.json({ ok: true })
  } catch (error) {
    return failFrom(error)
  }
}
