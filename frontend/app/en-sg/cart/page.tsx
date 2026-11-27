import type { Metadata } from "next"
import { CartPage } from "@/components/pages/cart-page"

export const metadata: Metadata = {
  title: "Your cart",
  description: "Review the Marz watches you selected and get in touch to continue.",
}

export default function CartRoute() {
  return <CartPage />
}
