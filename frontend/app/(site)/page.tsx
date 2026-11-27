import type { Metadata } from "next"
import { HomePage } from "@/components/pages/home-page"
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site"

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME} Watches - Marz, Resident and KD-Dadz` },
  description: SITE_DESCRIPTION,
}

/** Root marketing homepage — stays at `/` (hash sections), not a deep-link redirect. */
export default function RootPage() {
  return <HomePage />
}
