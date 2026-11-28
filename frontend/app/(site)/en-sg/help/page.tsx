import type { Metadata } from "next"
import { HelpPage } from "@/components/pages/help-page"
import { getCatalogData } from "@/lib/catalog"

export const metadata: Metadata = {
  title: "Help, privacy and terms",
  description: "Frequently asked questions, the Marz privacy policy and the terms and conditions of ordering.",
}

export default async function HelpRoute() {
  const { faqs, policies } = await getCatalogData()
  return <HelpPage faqs={faqs} policies={policies} />
}
