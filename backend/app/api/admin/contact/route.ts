import { denyUnlessAdmin } from "@/lib/admin-auth"
import { failFrom, refreshSite } from "@/lib/admin-api"
import { CONTACT_FIELDS, type ContactField, getContact, LINK_FIELDS } from "@/lib/content"
import { db } from "@/lib/db"

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** The shop's contact details (admin and staff). */
export async function GET() {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  return Response.json({ contact: await getContact() })
}

/**
 * Save the contact details (admin and staff): any of whatsapp, phone, email, address, mapUrl, hours and the
 * social links (instagram, facebook, tiktok, youtube, x). Empty fields are hidden on the site.
 */
export async function PATCH(request: Request) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  try {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>
    const data: Partial<Record<ContactField, string>> = {}
    const errors: Record<string, string> = {}
    for (const [field, max] of Object.entries(CONTACT_FIELDS) as [ContactField, number][]) {
      if (!(field in body)) continue
      let value = String(body[field] ?? "").trim().slice(0, max)
      if (field === "whatsapp" && value) {
        value = value.replace(/\D/g, "")
        if (value.length < 8 || value.length > 15) errors.whatsapp = "Use the full number with country code, e.g. 60123456789."
      }
      if (field === "email" && value && !EMAIL.test(value)) errors.email = "Enter a valid email address."
      if (LINK_FIELDS.includes(field) && value) {
        if (!/^https?:\/\//i.test(value)) value = `https://${value}`
        try {
          new URL(value)
        } catch {
          errors[field] = "Enter a valid link."
        }
      }
      data[field] = value
    }
    if (Object.keys(errors).length) return Response.json({ error: "Please check the highlighted fields.", errors }, { status: 400 })
    await db.contactSettings.upsert({ where: { id: "contact" }, update: data, create: { id: "contact", ...data } })
    refreshSite()
    return Response.json({ contact: await getContact() })
  } catch (error) {
    return failFrom(error)
  }
}
