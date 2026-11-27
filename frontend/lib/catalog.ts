import "server-only"
import { cache } from "react"
import type { Catalog, Collection } from "@/lib/catalog-shared"
import { db, toNumber } from "@/lib/db"
import { STORIES } from "@/lib/watch-stories"
import type { Watch } from "@/lib/watches"

/** Shown when a product has no photo left. */
const PLACEHOLDER = "/images/watches/marz-onyx/1.webp"

type ProductRow = Awaited<ReturnType<typeof loadProducts>>[number]

function loadProducts() {
  return db.product.findMany({
    where: { deletedAt: null, collection: { deletedAt: null } },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    include: { images: { orderBy: { position: "asc" } } },
  })
}

/** A product from the database, shaped the way every page shows a watch. */
function toWatch(product: ProductRow, collections: Collection[]): Watch {
  const kicker = collections.find((c) => c.id === product.collectionId)?.label ?? product.collectionId
  const images = product.images.length ? product.images.map((i) => i.url) : [PLACEHOLDER]
  const price = toNumber(product.price)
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
    ...(price > 0 ? { price } : {}),
  }
}

/**
 * Collections and watches as the shop shows them, from the database (anything in the recycle bin is left
 * out). Read once per request.
 */
export const getCatalog = cache(async (): Promise<Catalog> => {
  const [collectionRows, products] = await Promise.all([
    db.collection.findMany({ where: { deletedAt: null }, orderBy: [{ position: "asc" }, { createdAt: "asc" }] }),
    loadProducts(),
  ])
  const collections: Collection[] = collectionRows.map((c) => ({ id: c.id, label: c.label, tagline: c.tagline, ...(c.builtIn ? {} : { custom: true }) }))
  return { collections, watches: products.map((p) => toWatch(p, collections)) }
})
