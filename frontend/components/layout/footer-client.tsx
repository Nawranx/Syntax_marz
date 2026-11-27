"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Icon } from "@/components/icons/icon"
import { LANGUAGES_SECTION } from "@/components/navigation/menu-panes"
import { useNav } from "@/components/navigation/nav-context"
import { usePreferences } from "@/components/providers/preferences"
import { Modal } from "@/components/ui/modal"
import { localPath, ROUTES } from "@/lib/site"
import { cn } from "@/lib/utils"
import { getWatch } from "@/lib/watches"

/** Link inside a footer category; marks itself when it points at the current page. */
export function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  const pathname = usePathname()
  const current = pathname === href
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={cn("text-light-black decoration-rose-gold decoration-1 underline-offset-4 transition-colors duration-300 hover:text-accent hover:underline", current && "font-bold")}
    >
      {children}
    </Link>
  )
}

const PAGE_NAMES: Record<string, string> = {
  [ROUTES.cart]: "Your cart",
  [ROUTES.wishlist]: "Your wishlist",
  [ROUTES.getInTouch]: "Get in touch",
}

function crumbsFor(pathname: string) {
  const path = pathname.replace(/^\/en-sg(?=\/|$)/, "") || "/"
  if (path === "/") return []
  const home = { label: "Home", href: "/" }
  if (path === ROUTES.collection) return [home, { label: "Watches", href: localPath(ROUTES.collection) }]
  const watch = path.match(/^\/watches\/([^/]+)/)?.[1]
  if (watch) {
    const name = getWatch(watch)?.name ?? "Watch"
    return [home, { label: "Watches", href: localPath(ROUTES.collection) }, { label: name, href: pathname }]
  }
  return PAGE_NAMES[path] ? [home, { label: PAGE_NAMES[path], href: pathname }] : []
}

const SHARE = [
  { label: "Facebook", icon: "facebook", url: (u: string) => `https://www.facebook.com/sharer/sharer.php?u=${u}` },
  { label: "X", icon: "x", url: (u: string) => `https://twitter.com/intent/tweet?url=${u}` },
  { label: "LinkedIn", icon: "linkedin", url: (u: string) => `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
  { label: "Pinterest", icon: "pinterest", url: (u: string) => `https://pinterest.com/pin/create/button/?url=${u}` },
  { label: "WhatsApp", icon: "whatsapp", url: (u: string) => `https://wa.me/?text=${u}` },
] as const

/** Breadcrumb of the current page and share buttons, under the footer logo. */
export function FooterBreadcrumbShare() {
  const pathname = usePathname()
  const crumbs = crumbsFor(pathname)
  return (
    <div className="full-grid pb-8">
      <div className="col-[main] grid gap-6">
        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb">
            <ol className="legend100 flex flex-wrap items-center gap-x-1.5 text-dark-grey">
              {crumbs.map((crumb, i) => (
                <li key={crumb.href} className="flex items-center gap-1.5">
                  {i > 0 && <span aria-hidden>/</span>}
                  {i === crumbs.length - 1 ? (
                    <span aria-current="page" className="text-accent">
                      {crumb.label}
                    </span>
                  ) : (
                    <Link href={crumb.href} className="decoration-rose-gold decoration-1 underline-offset-4 transition-colors duration-300 hover:text-accent hover:underline">
                      {crumb.label}
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className="flex items-center gap-5">
          <span className="legend100 font-bold text-light-black">Share</span>
          <ul className="flex items-center gap-4">
            {SHARE.map((item) => (
              <li key={item.label}>
                <button
                  type="button"
                  aria-label={`Share on ${item.label} - Opens in a new tab`}
                  onClick={() => window.open(item.url(encodeURIComponent(window.location.href)), "_blank", "noopener,noreferrer")}
                  className="flex text-accent transition-transform duration-300 hover:-translate-y-0.5 hover:scale-110 [&_svg]:size-4"
                >
                  <Icon type={item.icon} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

/** "Read our statement" link opening the accessibility statement in a modal. */
export function FooterA11yLink({ label, heading, text }: { label: string; heading: string; text: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="cursor-pointer text-light-black decoration-rose-gold decoration-1 underline-offset-4 transition-colors duration-300 hover:text-accent hover:underline" onClick={() => setOpen(true)}>
        {label}
      </button>
      <Modal open={open} onOpenChange={setOpen} title={heading}>
        <div className="body50 space-y-4 [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-4" dangerouslySetInnerHTML={{ __html: text }} />
      </Modal>
    </>
  )
}

const CONTROL = "legend100 -mx-2 inline-flex w-fit cursor-pointer items-center gap-[1ex] p-2 leading-[1.375] transition-colors duration-300 hover:text-accent [&_svg]:size-4 m:[&_svg]:size-[1.125rem]"

function Toggle({ label, pressed, onToggle }: { label: string; pressed: boolean; onToggle: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={pressed} onClick={onToggle} className={CONTROL}>
      <span aria-hidden="true" className={cn("relative h-4 w-7 rounded-full transition-colors duration-300", pressed ? "bg-bordeaux" : "bg-dusk-mauve/60")}>
        <span className={cn("absolute top-0.5 left-0.5 size-3 rounded-full bg-white transition-transform duration-300", pressed && "translate-x-3 rtl:-translate-x-3")} />
      </span>
      {label}
      {pressed && <span className="visually-hidden">(active)</span>}
    </button>
  )
}

/** Language switch and accessibility toggles. */
export function FooterControlPanel() {
  const nav = useNav()
  const { reducedMotion, contrast, toggleReducedMotion, toggleContrast } = usePreferences()
  return (
    <div id="a11y" className="flex flex-wrap items-center gap-x-8 gap-y-2">
      <button
        type="button"
        aria-label="Singapore (EN) - Switch language"
        className={CONTROL}
        onClick={() => nav.open("menu", LANGUAGES_SECTION)}
      >
        <Icon type="language" />
        Singapore (EN)
      </button>
      <Toggle label="Reduce motion" pressed={reducedMotion} onToggle={toggleReducedMotion} />
      <Toggle label="Contrast" pressed={contrast} onToggle={toggleContrast} />
    </div>
  )
}
