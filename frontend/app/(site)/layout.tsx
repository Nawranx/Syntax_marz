import { CartToast } from "@/components/cart/cart-toast"
import { FloatingWhatsApp } from "@/components/layout/floating-whatsapp"
import { Footer } from "@/components/layout/footer"
import { HomeScrollReset } from "@/components/navigation/home-scroll-reset"
import { NavProvider } from "@/components/navigation/nav-context"
import { SiteHeader } from "@/components/navigation/site-header"
import { CatalogProvider } from "@/components/providers/catalog"
import { ContactProvider } from "@/components/providers/contact"
import { getCatalog, getCatalogData } from "@/lib/catalog"

/** The shop: top bar, page, footer and the floating WhatsApp button, with the catalog and contact details shared to every part. */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [catalog, { contact }] = await Promise.all([getCatalog(), getCatalogData()])
  return (
    <ContactProvider contact={contact}>
      <CatalogProvider catalog={catalog}>
        <NavProvider>
          <HomeScrollReset />
          <SiteHeader />
          {children}
          <Footer />
          <FloatingWhatsApp />
          <CartToast />
        </NavProvider>
      </CatalogProvider>
    </ContactProvider>
  )
}
