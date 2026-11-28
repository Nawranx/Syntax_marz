import "server-only"
import { cache } from "react"
import { freshFetch, shopFetch } from "@/lib/backend"
import type { Catalog, Collection } from "@/lib/catalog-shared"
import type { Contact, Faq, Policy } from "@/lib/shop-types"
import { STORIES } from "@/lib/watch-stories"
import type { Watch } from "@/lib/watches"

/** Shop data as the backend's GET /api/catalog returns it. */
export type CatalogData = {
  collections: { id: string; label: string; tagline: string; builtIn: boolean }[]
  products: {
    id: string
    slug: string
    name: string
    tagline: string
    description: string
    collectionId: string
    price: number | null
    originalPrice: number | null
    discountPercent: number
    pricing: { showPrice: boolean; price: number | null; salePrice: number | null }
    stock: number | null
    featured: boolean
    builtIn: boolean
    /** Product page copy set in the admin (null: built-in copy, or text made from the descriptions). */
    page: { headline: string | null; intro: string | null; story: string | null; craftHeading: string | null; craftText: string | null; spec: string | null }
    images: { url: string; colourName: string | null }[]
    videoMode: "DEFAULT" | "OFF" | "CUSTOM"
    video: { url: string; mimeType: string } | null
  }[]
  hero: { url: string; mimeType: string; name: string } | null
  faqs: Faq[]
  contact: Contact & { updatedAt?: string }
  policies: Policy[]
}

/** Shown when a product has no photo left. */
const PLACEHOLDER = "/images/watches/marz-onyx/1.webp"

/**
 * Product page copy: what was written in the admin first, then the built-in copy of the original models,
 * then text made from the product's descriptions.
 */
function storyFor(product: CatalogData["products"][number]): Watch["story"] {
  const builtIn = product.builtIn ? STORIES[product.slug] : undefined
  const page = product.page ?? { headline: null, intro: null, story: null, craftHeading: null, craftText: null, spec: null }
  return {
    headline: page.headline || builtIn?.headline || product.tagline,
    intro: page.intro || builtIn?.intro || product.tagline,
    story: page.story || builtIn?.story || product.description,
    craft: {
      heading: page.craftHeading || builtIn?.craft.heading || "Made to be worn",
      text: page.craftText || builtIn?.craft.text || `${product.description} Choose your favourite colour and add the ${product.name} to your cart.`,
    },
    spec: page.spec || builtIn?.spec || product.tagline,
  }
}

/** A product from the backend, shaped the way every page shows a watch. */
function toWatch(product: CatalogData["products"][number], collections: Collection[]): Watch {
  const kicker = collections.find((c) => c.id === product.collectionId)?.label ?? product.collectionId
  const images = product.images.length ? product.images.map((i) => i.url) : [PLACEHOLDER]
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    line: product.collectionId,
    kicker,
    tagline: product.tagline,
    description: product.description,
    image: images[0],
    images,
    colours: images.map((_, i) => product.images[i]?.colourName || `Photo ${i + 1}`),
    story: storyFor(product),
    featured: product.featured,
    custom: !product.builtIn,
    ...(product.price ? { price: product.price } : {}),
    ...(product.originalPrice ? { originalPrice: product.originalPrice, discountPercent: product.discountPercent } : {}),
    pricing: product.pricing,
    stock: product.stock,
  }
}

function toCatalog(data: CatalogData): Catalog {
  const collections: Collection[] = data.collections.map((c) => ({ id: c.id, label: c.label, tagline: c.tagline, ...(c.builtIn ? {} : { custom: true }) }))
  return { collections, watches: data.products.map((p) => toWatch(p, collections)) }
}

/** The shop's data from the backend, cached until it changes. Read once per request. */
export const getCatalogData = cache((): Promise<CatalogData> => shopFetch<CatalogData>("/api/catalog"))

/** Collections and watches as the shop shows them (anything in the recycle bin is left out). */
export const getCatalog = cache(async (): Promise<Catalog> => toCatalog(await getCatalogData()))

/** Admin pages: always the latest data, straight from the backend. */
export const getFreshCatalogData = cache((): Promise<CatalogData> => freshFetch<CatalogData>("/api/catalog"))
export const getFreshCatalog = cache(async (): Promise<Catalog> => toCatalog(await getFreshCatalogData()))
