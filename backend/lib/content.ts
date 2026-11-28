import { db } from "@/lib/db"

/** Contact fields the dashboard edits, with their limits. */
export const CONTACT_FIELDS = {
  whatsapp: 20,
  phone: 40,
  email: 120,
  address: 400,
  mapUrl: 500,
  hours: 200,
  instagram: 300,
  facebook: 300,
  tiktok: 300,
  youtube: 300,
  x: 300,
} as const

export type ContactField = keyof typeof CONTACT_FIELDS
export const LINK_FIELDS: ContactField[] = ["mapUrl", "instagram", "facebook", "tiktok", "youtube", "x"]
export const POLICY_IDS = ["privacy", "terms"] as const

/** The contact details (the single row is created empty the first time). */
export async function getContact() {
  const row = await db.contactSettings.upsert({ where: { id: "contact" }, update: {}, create: { id: "contact" } })
  const { id: _id, updatedAt, ...fields } = row
  return { ...fields, updatedAt: updatedAt.toISOString() }
}

export type Contact = Awaited<ReturnType<typeof getContact>>

/** FAQs in order (recycle bin left out). */
export async function listFaqs() {
  const rows = await db.faq.findMany({ where: { deletedAt: null }, orderBy: [{ position: "asc" }, { createdAt: "asc" }] })
  return rows.map((f) => ({ id: f.id, question: f.question, answer: f.answer, position: f.position, updatedAt: f.updatedAt.toISOString() }))
}

/** Privacy policy and Terms and conditions (empty ones are left out of the public page). */
export async function listPolicies() {
  const rows = await db.policyPage.findMany({ where: { id: { in: [...POLICY_IDS] } } })
  return POLICY_IDS.map((id) => {
    const row = rows.find((r) => r.id === id)
    return {
      id,
      title: row?.title ?? (id === "privacy" ? "Privacy policy" : "Terms and conditions"),
      body: row?.body ?? "",
      updatedAt: row?.updatedAt.toISOString() ?? null,
    }
  })
}
