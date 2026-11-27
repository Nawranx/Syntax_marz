import type { Metadata } from "next"
import { GetInTouchPage } from "@/components/pages/get-in-touch-page"

export const metadata: Metadata = {
  title: "Get in touch",
  description: "Contact Marz about a watch from the collection, your cart or your wishlist.",
}

export default function GetInTouchRoute() {
  return <GetInTouchPage />
}
