import { styleId, type Watch } from "@/lib/watches"

/** A collection (line) of watches: the three built-in lines plus any created in the admin. */
export type Collection = { id: string; label: string; tagline: string; custom?: boolean }

/** Everything the shop shows: collections and watches, built-in and admin-added (see lib/catalog.ts). */
export type Catalog = { collections: Collection[]; watches: Watch[] }

export function watchesIn(catalog: Catalog, collection: string) {
  return catalog.watches.filter((w) => w.line === collection)
}

export function findWatch(catalog: Catalog, slug: string) {
  return catalog.watches.find((w) => w.slug === slug)
}

export function featuredWatches(catalog: Catalog) {
  return catalog.watches.filter((w) => w.featured)
}

/** Resolve a wishlist id (`slug:style`) back to its watch, style number and photo. */
export function findStyle(catalog: Catalog, id: string) {
  const [slug, raw] = id.split(":")
  const watch = findWatch(catalog, slug ?? "")
  if (!watch) return null
  const style = Math.min(Math.max(Number(raw) || 1, 1), watch.images.length)
  return { id: styleId(watch.slug, style), watch, style, image: watch.images[style - 1] }
}

/** URL-safe id from a name: "Marz Onyx II" → "marz-onyx-ii". */
export function slugify(name: string) {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
}
