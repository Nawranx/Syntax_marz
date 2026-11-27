import type { Metadata } from "next"
import { CollectionPage } from "@/components/pages/collection-page"

export const metadata: Metadata = {
  title: "The collection",
  description: "Every Marz watch: the Marz, Resident and KD-Dadz lines, in every style.",
}

export default function CollectionRoute() {
  return <CollectionPage />
}
