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
    featured: boolean
    builtIn: boolean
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
    story: (product.builtIn && STORIES[product.slug]) || {
      headline: product.tagline,
      intro: product.tagline,
      story: product.description,
      craft: {
        heading: "Made to be worn",
        text: `${product.description} Choose your favourite colour and add the ${product.name} to your cart.`,
      },
      spec: product.tagline,
    },
    featured: product.featured,
    custom: !product.builtIn,
    ...(product.price ? { price: product.price } : {}),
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
