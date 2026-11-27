import { getWatch, type Watch, WATCH_COLLECTIONS, WATCH_LINES, watchPath, watchesInLine } from "@/lib/watches"

export type NavLink = { label: string; href: string; ariaLabel?: string }

/** One watch card in the menu. */
export type BentoItem = { label: string; href: string; image: string }

export type MenuSection = { label: string; items: BentoItem[]; actions: NavLink[] }

const ACTIONS: NavLink[] = [
  { label: "Get in touch", href: "/get-in-touch", ariaLabel: "Get in touch" },
  { label: "Your cart", href: "/cart", ariaLabel: "Your cart" },
]

const toItem = (watch: Watch): BentoItem => ({ label: watch.name, href: watchPath(watch.slug), image: watch.image })

/** Watches shown in the "Featured" section, which opens first like the reference menu. */
const FEATURED = ["marz-onyx", "marz-jubilee", "resident-elite", "kd-dadz-prime"]

/** "Featured", then one menu section per line: Marz, Resident, KD-Dadz. */
export const menuSections: MenuSection[] = [
  {
    label: "Featured",
    items: FEATURED.map((slug) => getWatch(slug)).filter((watch): watch is Watch => Boolean(watch)).map(toItem),
    actions: [],
  },
  ...WATCH_LINES.map((line) => ({
    label: line.label,
    items: watchesInLine(line.id).map(toItem),
    actions: ACTIONS,
  })),
].filter((section) => section.items.length > 0)

export const menuShortcuts: NavLink[] = [
  { label: "The collection", href: "/watches", ariaLabel: "The Marz collection" },
  { label: "Get in touch", href: "/get-in-touch", ariaLabel: "Get in touch" },
  { label: "Cart", href: "/cart", ariaLabel: "Your cart" },
  { label: "Wishlist", href: "/wishlist", ariaLabel: "Your wishlist" },
]

export const searchShortcuts: NavLink[] = [
  ...WATCH_LINES.flatMap((line) => watchesInLine(line.id).slice(0, 1)).map((watch) => ({
    label: watch.name,
    href: watchPath(watch.slug),
  })),
  { label: "Get in touch", href: "/get-in-touch", ariaLabel: "Get in touch" },
  { label: "Your cart", href: "/cart", ariaLabel: "Your cart" },
]

/** Watches whose name or line matches a search query. */
export function searchWatches(query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return WATCH_COLLECTIONS.filter((watch) => {
    const haystack = `${watch.name} ${watch.kicker} ${watch.tagline}`.toLowerCase()
    return words.every((word) => haystack.includes(word))
  })
}

/** Line section containing the watch page at `pathname` (Featured only as a fallback), or -1. */
export function sectionForPath(pathname: string) {
  const path = pathname.replace(/^\/en-sg/, "")
  const matches = (index: number) => menuSections[index].items.some((item) => path === item.href)
  const line = menuSections.findIndex((_, index) => index > 0 && matches(index))
  return line !== -1 ? line : matches(0) ? 0 : -1
}
