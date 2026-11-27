import { type Catalog, featuredWatches, watchesIn } from "@/lib/catalog-shared"
import { type Watch, watchPath } from "@/lib/watches"

export type NavLink = { label: string; href: string; ariaLabel?: string }

/** One watch card in the menu. */
export type BentoItem = { label: string; href: string; image: string }

export type MenuSection = { label: string; items: BentoItem[]; actions: NavLink[] }

const ACTIONS: NavLink[] = [
  { label: "Get in touch", href: "/get-in-touch", ariaLabel: "Get in touch" },
  { label: "Your wishlist", href: "/wishlist", ariaLabel: "Your wishlist" },
]

const toItem = (watch: Watch): BentoItem => ({ label: watch.name, href: watchPath(watch.slug), image: watch.image })

/** "Featured" (watches featured in the admin), then one menu section per collection. */
export function menuSections(catalog: Catalog): MenuSection[] {
  return [
    { label: "Featured", items: featuredWatches(catalog).map(toItem), actions: [] },
    ...catalog.collections.map((collection) => ({
      label: collection.label,
      items: watchesIn(catalog, collection.id).map(toItem),
      actions: ACTIONS,
    })),
  ].filter((section) => section.items.length > 0)
}

export const menuShortcuts: NavLink[] = [
  { label: "The collection", href: "/watches", ariaLabel: "The Marz collection" },
  { label: "Get in touch", href: "/get-in-touch", ariaLabel: "Get in touch" },
  { label: "Wishlist", href: "/wishlist", ariaLabel: "Your wishlist" },
  { label: "Cart", href: "/cart", ariaLabel: "Your cart" },
]

export function searchShortcuts(catalog: Catalog): NavLink[] {
  return [
    ...catalog.collections.flatMap((c) => watchesIn(catalog, c.id).slice(0, 1)).map((watch) => ({
      label: watch.name,
      href: watchPath(watch.slug),
    })),
    { label: "Get in touch", href: "/get-in-touch", ariaLabel: "Get in touch" },
    { label: "Your wishlist", href: "/wishlist", ariaLabel: "Your wishlist" },
  ]
}

/** Watches whose name or collection matches a search query. */
export function searchWatches(catalog: Catalog, query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return catalog.watches.filter((watch) => {
    const haystack = `${watch.name} ${watch.kicker} ${watch.tagline}`.toLowerCase()
    return words.every((word) => haystack.includes(word))
  })
}

/** Collection section containing the watch page at `pathname` (Featured only as a fallback), or -1. */
export function sectionForPath(sections: MenuSection[], pathname: string) {
  const path = pathname.replace(/^\/en-sg/, "")
  const matches = (index: number) => sections[index].items.some((item) => path === item.href)
  const line = sections.findIndex((_, index) => index > 0 && matches(index))
  return line !== -1 ? line : sections.length && matches(0) ? 0 : -1
}
