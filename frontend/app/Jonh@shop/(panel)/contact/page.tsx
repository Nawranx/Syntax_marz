import type { Metadata } from "next"
import { ContactManager } from "@/components/admin/contact-manager"
import { adminFetch } from "@/lib/backend"
import type { Contact } from "@/lib/shop-types"

export const metadata: Metadata = { title: "Contact" }

export default async function AdminContactPage() {
  const { contact } = await adminFetch<{ contact: Contact & { updatedAt?: string } }>("/api/admin/contact")
  const { whatsapp, phone, email, address, mapUrl, hours, instagram, facebook, tiktok, youtube, x } = contact
  return <ContactManager contact={{ whatsapp, phone, email, address, mapUrl, hours, instagram, facebook, tiktok, youtube, x }} />
}
