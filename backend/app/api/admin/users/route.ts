import { currentUser, denyUnlessRoleAdmin, generatePassword, hashPassword } from "@/lib/admin-auth"
import { failFrom } from "@/lib/admin-api"
import { db } from "@/lib/db"
import { adminLoginUrl } from "@/lib/env"
import { sendAccountEmail } from "@/lib/mailer"
import { EMAIL, ROLES, toUser } from "@/lib/users"

/** Everyone who can sign in to the dashboard (admins only). */
export async function GET() {
  const denied = await denyUnlessRoleAdmin()
  if (denied) return denied
  const me = (await currentUser())!
  const users = await db.admin.findMany({ orderBy: [{ role: "asc" }, { createdAt: "asc" }] })
  return Response.json({ users: users.map((u) => toUser(u, me.id)) })
}

/**
 * Invite someone (admins only): { name, email, role }. The system generates their password, returns it once
 * (to show and copy) and emails them a welcome with the sign-in link and that password.
 */
export async function POST(request: Request) {
  const denied = await denyUnlessRoleAdmin()
  if (denied) return denied
  try {
    const me = (await currentUser())!
    const body = (await request.json().catch(() => ({}))) as { name?: string; email?: string; role?: string }
    const name = String(body.name ?? "").trim().slice(0, 60)
    const email = String(body.email ?? "").trim().toLowerCase().slice(0, 120)
    const role = ROLES.find((r) => r === body.role)
    const errors: Record<string, string> = {}
    if (!name) errors.name = "Enter their name."
    if (!EMAIL.test(email)) errors.email = "Enter a valid email address."
    else if (await db.admin.findUnique({ where: { email } })) errors.email = "Someone already signs in with this email."
    if (!role) errors.role = "Choose Admin or Staff."
    if (Object.keys(errors).length) return Response.json({ error: "Please check the highlighted fields.", errors }, { status: 400 })

    const password = generatePassword()
    const user = await db.admin.create({ data: { name, email, role: role!, invitedById: me.id, ...hashPassword(password) } })
    const emailSent = await sendAccountEmail({ to: email, name, role: role!, password, kind: "invite", invitedBy: me.name, loginUrl: adminLoginUrl() })
    return Response.json({ user: toUser(user, me.id), password, emailSent })
  } catch (error) {
    return failFrom(error)
  }
}
