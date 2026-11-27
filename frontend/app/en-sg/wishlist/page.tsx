import type { Metadata } from "next"
import { WishlistPage } from "@/components/pages/wishlist-page"

export const metadata: Metadata = {
  title: "Your wishlist",
  description: "Your favourite Marz watches, saved on this device.",
}

export default function WishlistRoute() {
  return <WishlistPage />
}
