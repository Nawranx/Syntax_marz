import { fail, failFrom, refreshSite } from "@/lib/admin-api"
import { db } from "@/lib/db"
import { sendMessageEmails } from "@/lib/mailer"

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
    const saved = await db.message.create({ data: { name, email, message } })
    // Thank-you to the sender and a notification to the team (a mail problem never loses the message).
    await sendMessageEmails({ name, email, message, createdAt: saved.createdAt.toISOString() })
    refreshSite()
    return Response.json({ ok: true })
  } catch (error) {
    return failFrom(error)
  }
}
