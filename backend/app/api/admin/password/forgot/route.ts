import { randomInt } from "node:crypto"
import { fail, failFrom } from "@/lib/admin-api"
import { db } from "@/lib/db"
import { sendResetCode } from "@/lib/mailer"
import { hashCode } from "@/lib/reset-code"

const MINUTES = 15
/** One new code per minute per account. */
const WAIT_SECONDS = 60

/**
 * Forgot password, step 1: { email }. Emails a 6-digit code (valid 15 minutes, 5 tries) to the account.
 * An email that isn't an account gets the same neutral answer as a typing mistake.
 */
export async function POST(request: Request) {
  try {
    const { email = "" } = (await request.json().catch(() => ({}))) as { email?: string }
    const clean = email.trim().toLowerCase()
    const user = clean ? await db.admin.findUnique({ where: { email: clean } }) : null
    if (!user) {
      await new Promise((r) => setTimeout(r, 500))
      return fail("Please enter your correct account email.", 400)
    }
    const recent = await db.passwordResetCode.findFirst({ where: { adminId: user.id, createdAt: { gt: new Date(Date.now() - WAIT_SECONDS * 1000) } } })
    if (recent) return fail("A code was just sent. Please check your inbox, or wait a minute to ask for another.", 429)

    const code = String(randomInt(0, 1_000_000)).padStart(6, "0")
    // Only the newest code works.
    await db.passwordResetCode.updateMany({ where: { adminId: user.id, usedAt: null }, data: { usedAt: new Date() } })
    await db.passwordResetCode.create({ data: { adminId: user.id, codeHash: hashCode(code), expiresAt: new Date(Date.now() + MINUTES * 60_000) } })
    const sent = await sendResetCode(user.email, user.name, code, MINUTES)
    if (!sent) return fail("We couldn't send the email right now. Please try again in a moment.", 503)
    return Response.json({ ok: true, minutes: MINUTES })
  } catch (error) {
    return failFrom(error)
  }
}
