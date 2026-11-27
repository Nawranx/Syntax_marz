import { BRAND } from "@/brand/brand"
import { WATCH_COLLECTIONS, watchPath } from "@/lib/watches"

export const LOCALE = "en-sg"
export const SITE_NAME = BRAND.name
export const SITE_DESCRIPTION = "Discover the Marz watch collection: Marz, Resident and KD-Dadz timepieces, in every style."

/** App routes keyed by path (without locale). */
export const ROUTES = {
  collection: "/watches",
  wishlist: "/wishlist",
  cart: "/cart",
  getInTouch: "/get-in-touch",
} as const

export type ResolvedLink = {
  href: string
  external: boolean
}

const WATCH_PATHS = new Set(WATCH_COLLECTIONS.map((w) => watchPath(w.slug)))

const APP_PATHS = new Set<string>([...Object.values(ROUTES), ...WATCH_PATHS])

/**
 * Resolve an href to a page of this app.
 * Known routes (collection, watches, cart, get-in-touch, wishlist), hashes, mailto: and tel: stay live;
 * anything else becomes `#`.
 */
export function resolveHref(href?: string | null): ResolvedLink {
  if (!href || href === "#") return { href: "#", external: false }
  if (href.startsWith("#")) return { href, external: false }
  if (href.startsWith("mailto:") || href.startsWith("tel:")) return { href, external: false }
  if (/^https?:/.test(href)) return { href: "#", external: false }

  const path = href.replace(/^\/en-sg(?=\/|$)/, "") || "/"
  const clean = path.split(/[?#]/)[0].replace(/\/$/, "") || "/"

  if (clean === "/") return { href: "/", external: false }
  if (APP_PATHS.has(clean)) return { href: localPath(clean), external: false }
  return { href: "#", external: false }
}

export function localPath(path: string) {
  return `/${LOCALE}${path.startsWith("/") ? path : `/${path}`}`
}
