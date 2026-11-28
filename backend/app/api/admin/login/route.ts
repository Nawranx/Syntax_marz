import { adminConfigured, checkCredentials, startSession } from "@/lib/admin-auth"
import { fail } from "@/lib/admin-api"
import { db } from "@/lib/db"

/** Sign in to the dashboard: { email, password }. */
export async function POST(request: Request) {
  if (!(await adminConfigured())) return fail("The admin is locked: set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env.local, then run `bun run db:seed`.", 503)
  const { email, password } = (await request.json().catch(() => ({}))) as { email?: string; password?: string }
  const user = email && password ? await checkCredentials(email, password) : null
  if (!user) {
    await new Promise((r) => setTimeout(r, 600)) // slow down guessing
    return fail("That email or password is not right.", 401)
  }
  await db.admin.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
  await startSession(user)
  return Response.json({ ok: true })
}
