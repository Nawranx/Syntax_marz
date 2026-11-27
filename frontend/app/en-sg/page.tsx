import type { Metadata } from "next"
import { HomePage } from "@/components/pages/home-page"
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site"

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME} Watches - Marz, Resident and KD-Dadz` },
  description: SITE_DESCRIPTION,
}

/** Locale index mirrors `/` — homepage with hash sections. */
export default function LocaleIndexPage() {
  return <HomePage />
}
