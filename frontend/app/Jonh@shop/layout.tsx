import type { Metadata } from "next"

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Marz admin" },
  robots: { index: false, follow: false },
}

/** Admin dashboard: never cached, never indexed. */
export const dynamic = "force-dynamic"

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children
}
