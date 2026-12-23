import { Fragment } from "react"
import Link from "next/link"
import { BrandIcon, type BrandIconName } from "@/components/icons/brand-icon"
import { Icon } from "@/components/icons/icon"
import { localPath, ROUTES, SITE_NAME } from "@/lib/site"
import { getCatalog } from "@/lib/catalog"
import type { Catalog } from "@/lib/catalog-shared"
import { watchPath } from "@/lib/watches"
import { cn } from "@/lib/utils"
import { BRAND } from "@/brand/brand"
import { ContactDetails } from "./contact-details"
import { FooterA11yLink, FooterBreadcrumbShare, FooterControlPanel, FooterLink } from "./footer-client"

const ACCESSIBILITY = {
  label: "Accessibility",
  link: "Read our statement",
  heading: "Accessibility statement",
  text: `<p>We want this website to work for everyone. Our ongoing accessibility efforts work toward conforming to the Web Content Accessibility Guidelines (WCAG).</p>
<p>We welcome your feedback. If something is hard to use, please tell us as precisely as possible so we can look into it.</p>
<p>You can reach us through our <a href="${localPath(ROUTES.getInTouch)}">Get in touch</a> page.</p>`,
}

type FooterCategory = {
  label: string
  icon?: BrandIconName
  href?: string
  primary?: boolean
  links: { label: string; href: string; startsNewGroup?: boolean }[]
}

const COLLECTION = localPath(ROUTES.collection)

const categories = (catalog: Catalog): FooterCategory[] => [
  {
    label: "Marz watches",
    icon: "watches",
    href: COLLECTION,
    primary: true,
    links: [
      ...catalog.watches.map((watch) => ({ label: watch.name, href: localPath(watchPath(watch.slug)) })),
      { label: "The collection", href: COLLECTION, startsNewGroup: true },
    ],
  },
  {
    label: "Lines",
    icon: "newIn",
    links: catalog.collections.map((line) => ({ label: line.label, href: `${COLLECTION}#line-${line.id}` })),
  },
  {
    label: "Your selection",
    icon: "gifting",
    links: [
      { label: "Your wishlist", href: localPath(ROUTES.wishlist) },
      { label: "Your cart", href: localPath(ROUTES.cart) },
    ],
  },
  {
    label: "Help and support",
    icon: "faq",
    links: [
      { label: "Get in touch", href: localPath(ROUTES.getInTouch) },
      { label: "FAQ", href: `${localPath(ROUTES.help)}#faq` },
      { label: "Privacy policy", href: `${localPath(ROUTES.help)}#privacy` },
      { label: "Terms and conditions", href: `${localPath(ROUTES.help)}#terms` },
    ],
  },
]

function CategoryHeading({ category, id }: { category: { label: string; href?: string; primary?: boolean; icon?: BrandIconName }; id: string }) {
  const className = cn(
    "flex items-start gap-2 font-bold text-accent [&_svg]:mt-[0.12em] [&_svg]:size-[1.15em]",
    category.primary ? "text-[clamp(1rem,0.875rem+0.625vw,1.625rem)]" : "text-[length:var(--baseline-font-size)]",
  )
  return category.href ? (
    <Link id={id} href={category.href} className={cn(className, "decoration-rose-gold decoration-1 underline-offset-4 transition-colors duration-300 hover:text-accent hover:underline")}>
      {category.icon && <BrandIcon type={category.icon} />}
      {category.label}
    </Link>
  ) : (
    <span id={id} className={className}>
      {category.icon && <BrandIcon type={category.icon} />}
      {category.label}
    </span>
  )
}

/** Footer: centred logo, link categories, control panel, legal line and the closing banner. */
export async function Footer() {
  const CATEGORIES = categories(await getCatalog())
  return (
    <footer id="footer" className="w-full">
      <section className="flex justify-center pt-10 pb-[3.75rem] m:pb-10">
        <Link href="/" aria-label={`${SITE_NAME} - Go to home page`} className="block transition-transform duration-300 hover:scale-[1.04]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={BRAND.logos.onLight.src} alt="" width={BRAND.logos.onLight.width} height={BRAND.logos.onLight.height} className="h-[60px] w-auto m:h-[77px] l:h-[max(77px,5.35rem)]" />
        </Link>
      </section>

      <FooterBreadcrumbShare />

      <div className="relative z-[1] bg-light-grey">
        <div className="full-grid pt-10 pb-6 m:pt-[3.75rem] m:pb-11">
          <nav aria-label="Footer navigation" className="contents">
            <ul className="footer-categories">
              {CATEGORIES.map((category, index) => (
                <Fragment key={category.label}>
                  {/* Accessibility sits right before the last category. */}
                  {index === CATEGORIES.length - 1 && (
                    <li>
                      <CategoryHeading category={{ label: ACCESSIBILITY.label }} id="footer-accessibility" />
                      <ul aria-labelledby="footer-accessibility">
                        <li>
                          <FooterA11yLink label={ACCESSIBILITY.link} heading={ACCESSIBILITY.heading} text={ACCESSIBILITY.text} />
                        </li>
                      </ul>
                    </li>
                  )}
                  <li>
                    <CategoryHeading category={category} id={`footer-${index}`} />
                    <ul aria-labelledby={`footer-${index}`}>
                      {category.links.map((link) => (
                        <li key={link.href + link.label} className={cn(link.startsNewGroup && "mt-[var(--baseline)]")}>
                          <FooterLink href={link.href}>{link.label}</FooterLink>
                        </li>
                      ))}
                    </ul>
                  </li>
                </Fragment>
              ))}
            </ul>
          </nav>
        </div>

        {/* Contact details and social links from the dashboard (hidden while none are set). */}
        <div className="full-grid pb-8 m:pb-10">
          <ContactDetails className="col-[main] [&_dl]:m:grid-cols-3 [&_dl]:xl:grid-cols-5" />
        </div>

        <div role="separator" className="mx-[var(--outer-margin)] h-px bg-grey" />

        <div className="full-grid pt-[1.875rem] pb-5">
          <div className="col-[main]">
            <FooterControlPanel />
          </div>
        </div>

        <section className="full-grid pt-[1.875rem] pb-[0.9375rem]">
          <ul className="col-[main] flex flex-wrap justify-center gap-2.5 text-[clamp(0.75rem,0.625rem+0.3125vw,1rem)] leading-[1.375] whitespace-nowrap text-light-black [&>li:not(:last-child)]:after:ms-2.5 [&>li:not(:last-child)]:after:content-['-']">
            <li>
              © {SITE_NAME} {new Date().getFullYear()}
            </li>
            <li>
              <Link href={`${localPath(ROUTES.help)}#privacy`} className="tap-area [--tap-x:0.25rem] [--tap-y:0.25rem] hover:text-accent hover:underline">
                Privacy policy
              </Link>
            </li>
            <li>
              <Link href={`${localPath(ROUTES.help)}#terms`} className="tap-area [--tap-x:0.25rem] [--tap-y:0.25rem] hover:text-accent hover:underline">
                Terms and conditions
              </Link>
            </li>
          </ul>
        </section>
      </div>

      <div className="relative w-full pb-[calc(900/780*100vw)] [clip-path:inset(0)] m:pb-[calc(675/2880*100vw)]">
        <aside
          aria-label="The Marz collection"
          className="light-theme fixed bottom-0 grid h-[calc(900/780*100vw)] w-screen place-items-center border-t border-ink/[0.08] bg-white text-center m:h-[calc(675/2880*100vw)]"
        >
          <div className="full-grid">
            <div className="col-[main] grid justify-items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={BRAND.logos.onLight.src} alt="" width={BRAND.logos.onLight.width} height={BRAND.logos.onLight.height} className="mb-[clamp(1rem,2vw,1.75rem)] h-[clamp(3.5rem,5vw,5rem)] w-auto" />
              <p className="headline50 mb-2.5">Every style, every day</p>
              <Link
                href={COLLECTION}
                className="legend100 tap-area inline-flex items-center gap-2 font-bold text-accent transition-colors duration-300 hover:text-bordeaux [&_svg]:transition-transform [&_svg]:duration-300 hover:[&_svg]:translate-x-1 [&_svg]:size-3 s:[&_svg]:size-3.5"
              >
                Discover the collection
                <Icon type="arrowRight" />
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </footer>
  )
}
