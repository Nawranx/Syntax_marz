import type { Metadata } from "next"
import { FaqManager } from "@/components/admin/faq-manager"
import { adminFetch } from "@/lib/backend"
import type { Faq, Policy } from "@/lib/shop-types"
import { localPath, ROUTES } from "@/lib/site"

export const metadata: Metadata = { title: "FAQ" }

export default async function AdminFaqPage() {
  const [{ faqs }, { policies }] = await Promise.all([
    adminFetch<{ faqs: Faq[] }>("/api/admin/faqs"),
    adminFetch<{ policies: Policy[] }>("/api/admin/policies"),
  ])
  return <FaqManager faqs={faqs} policies={policies} helpUrl={localPath(ROUTES.help)} />
}
