import type { Metadata, Viewport } from "next"
import localFont from "next/font/local"
import { HomeScrollReset } from "@/components/navigation/home-scroll-reset"
import { NavProvider } from "@/components/navigation/nav-context"
import { SiteHeader } from "@/components/navigation/site-header"
import { PreferencesProvider, preferencesScript } from "@/components/providers/preferences"
import { BRAND } from "@/brand/brand"
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site"
import { FloatingWhatsApp } from "@/components/layout/floating-whatsapp"
import { Footer } from "@/components/layout/footer"
import "./globals.css"

/** Brand fonts (MARZ brand guidelines v2): Manrope for body and interface, Cormorant Garamond for headlines. */
const manrope = localFont({
  variable: "--font-manrope",
  display: "swap",
  src: [
    { path: "./fonts/manrope-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/manrope-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/manrope-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  fallback: ["Helvetica", "Arial", "sans-serif"],
})

const cormorant = localFont({
  variable: "--font-cormorant",
  display: "swap",
  src: [
    { path: "./fonts/cormorant-garamond-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/cormorant-garamond-latin-500-italic.woff2", weight: "500", style: "italic" },
  ],
  fallback: ["Georgia", "Times New Roman", "serif"],
})

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")),
  title: {
    default: `${SITE_NAME} Watches`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  appleWebApp: { title: SITE_NAME },
  openGraph: { siteName: SITE_NAME, type: "website" },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: BRAND.colors.ink,
  colorScheme: "light",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-SG" dir="ltr" className={`${manrope.variable} ${cormorant.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: preferencesScript }} />
      </head>
      <body>
        <PreferencesProvider>
          <NavProvider>
            <HomeScrollReset />
            <SiteHeader />
            {children}
            <Footer />
            <FloatingWhatsApp />
          </NavProvider>
        </PreferencesProvider>
      </body>
    </html>
  )
}
