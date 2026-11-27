import type { Metadata } from "next"
import FloatingDockDemo from "@/components/floating-dock-demo"

export const metadata: Metadata = {
  title: "Floating dock",
  robots: { index: false },
}

/** Demo page for the Aceternity floating dock. */
export default function FloatingDockRoute() {
  return (
    <main id="main">
      <FloatingDockDemo />
    </main>
  )
}
