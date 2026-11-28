import { adminConfigured, checkCredentials, startSession } from "@/lib/admin-auth"
import { fail } from "@/lib/admin-api"
import { db } from "@/lib/db"
import { recordLogin } from "@/lib/login-events"
import { checkPassword } from "@/lib/password-health"

/** Sign in to the dashboard: { email, password, location? }. Every sign-in is recorded and emailed to the person. */
export async function POST(request: Request) {
  if (!(await adminConfigured())) return fail("The admin is locked: set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env.local, then run `bun run db:seed`.", 503)
  const { email, password, location } = (await request.json().catch(() => ({}))) as {
    email?: string
    password?: string
    /** From the browser, only if the person allowed location. */
    location?: { latitude?: number; longitude?: number; accuracy?: number } | null
  }
  const user = email && password ? await checkCredentials(email, password) : null
  if (!user) {
    await new Promise((r) => setTimeout(r, 600)) // slow down guessing
    return fail("Please enter the correct email and password.", 401)
  }
  await db.admin.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
  await startSession(user)
  // Saved with the time, IP, device, browser and location, and emailed to the person.
  await recordLogin(user, request.headers, location).catch((error) => console.error("[login] could not record the sign-in:", error))
  // Weak or leaked password: shown as a pop-up after every sign-in, emailed at most once a week.
  const warnings = await checkPassword(user, password!).catch(() => ({ weak: false, leaked: false }))
  return Response.json({ ok: true, warnings })
}
