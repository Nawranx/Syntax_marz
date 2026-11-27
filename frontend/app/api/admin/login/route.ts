import { adminConfigured, credentialsMatch, startSession } from "@/lib/admin-auth"
import { fail } from "@/lib/admin-api"

/** Sign in to the admin with ADMIN_EMAIL and ADMIN_PASSWORD from .env. */
export async function POST(request: Request) {
  if (!(await adminConfigured())) return fail("The admin is locked: set ADMIN_EMAIL and ADMIN_PASSWORD in the .env file and restart the server.", 503)
  const { email, password } = (await request.json().catch(() => ({}))) as { email?: string; password?: string }
  if (!email || !password || !(await credentialsMatch(email, password))) {
    await new Promise((r) => setTimeout(r, 600)) // slow down guessing
    return fail("That email or password is not right.", 401)
  }
  await startSession()
  return Response.json({ ok: true })
}
