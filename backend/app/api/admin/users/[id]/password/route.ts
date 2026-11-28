import { currentUser, denyUnlessRoleAdmin, generatePassword, hashPassword, startSession } from "@/lib/admin-auth"
import { fail, failFrom } from "@/lib/admin-api"
import { db } from "@/lib/db"
import { adminLoginUrl } from "@/lib/env"
import { sendAccountEmail } from "@/lib/mailer"

type Context = { params: Promise<{ id: string }> }

/**
 * Resend a password (admins only): a new one is generated, returned once (to show and copy) and emailed to
 * the person. Their old password stops working and they are signed out everywhere.
 */
export async function POST(_request: Request, { params }: Context) {
  const denied = await denyUnlessRoleAdmin()
  if (denied) return denied
  try {
    const me = (await currentUser())!
    const { id } = await params
    const user = await db.admin.findUnique({ where: { id } })
    if (!user) return fail("User not found.", 404)
    const password = generatePassword()
    const updated = await db.admin.update({ where: { id }, data: hashPassword(password) })
    if (updated.id === me.id) await startSession(updated) // stay signed in yourself
    const emailSent = await sendAccountEmail({
      to: user.email,
      name: user.name,
      role: user.role,
      password,
      kind: "reset",
      invitedBy: me.name,
      loginUrl: adminLoginUrl(),
    })
    return Response.json({ password, emailSent })
  } catch (error) {
    return failFrom(error)
  }
}
