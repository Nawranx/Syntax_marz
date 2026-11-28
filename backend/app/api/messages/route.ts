import { fail, failFrom, refreshSite } from "@/lib/admin-api"
import { db } from "@/lib/db"

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Get in touch form: saves the message for the admin's Messages page. */
export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>
    // Hidden field a person never fills in: quietly drop bots.
    if (typeof body.company === "string" && body.company) return Response.json({ ok: true })
    const name = String(body.name ?? "").trim().slice(0, 120)
    const email = String(body.email ?? "").trim().slice(0, 200)
    const message = String(body.message ?? "").trim().slice(0, 4000)
    if (!name || !message || !EMAIL.test(email)) return fail("Please fill in your name, a valid email and your message.")
    await db.message.create({ data: { name, email, message } })
    refreshSite()
    return Response.json({ ok: true })
  } catch (error) {
    return failFrom(error)
  }
}
