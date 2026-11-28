import { deleteUnusedFiles } from "@/lib/cloudinary"
import { db, toNumber } from "@/lib/db"
import { enforceFeaturedLimit } from "@/lib/featured"
import { formatPrice } from "@/lib/money"
import { STATUS_FROM_DB } from "@/lib/orders"
import type { BinItem, BinKind } from "@/lib/shop-types"

/**
 * Recycle bin. Deleting in the admin only sets `deletedAt` (soft delete): the record disappears from the
 * shop and the admin lists but stays restorable for TRASH_DAYS days. Deleting for good removes the record
 * and its Cloudinary files, except files another product or an order still uses. Orders keep their own copy
 * of what was bought, so deleting a product never changes past orders.
 */
export const TRASH_DAYS = 30

export class BinError extends Error {}

const deleted = { deletedAt: { not: null } } as const

/** Everything in the bin, newest first. */
export async function binItems(): Promise<BinItem[]> {
  const [products, collections, orders, messages, media, faqs] = await Promise.all([
    db.product.findMany({ where: deleted, include: { images: { orderBy: { position: "asc" }, take: 1 }, collection: true } }),
    db.collection.findMany({ where: deleted, include: { products: { where: deleted, select: { deletedAt: true } } } }),
    db.order.findMany({ where: deleted, include: { items: true } }),
    db.message.findMany({ where: deleted }),
    db.media.findMany({ where: deleted, include: { product: { select: { name: true } } } }),
    db.faq.findMany({ where: deleted }),
  ])
  const items: BinItem[] = [
    ...faqs.map((f) => ({
      key: `faq:${f.id}`,
      kind: "faq" as const,
      label: f.question,
      details: f.answer,
      deletedAt: f.deletedAt!.toISOString(),
    })),
    ...products.map((p) => ({
      key: `product:${p.id}`,
      kind: "product" as const,
      label: p.name,
      details: [p.collection.label, p.price ? formatPrice(toNumber(p.price)) : "No price"].join(" · "),
      image: p.images[0]?.url,
      deletedAt: p.deletedAt!.toISOString(),
    })),
    ...collections.map((c) => {
      const withIt = c.products.filter((p) => p.deletedAt?.getTime() === c.deletedAt!.getTime()).length
      return {
      key: `collection:${c.id}`,
      kind: "collection" as const,
      label: `${c.label} collection`,
      details: withIt ? `${c.tagline} · with ${withIt} ${withIt === 1 ? "product" : "products"}` : c.tagline,
      deletedAt: c.deletedAt!.toISOString(),
      }
    }),
    ...orders.map((o) => ({
      key: `order:${o.id}`,
      kind: "order" as const,
      label: `Order ${o.id} · ${o.customerName}`,
      details: `${o.items.reduce((n, i) => n + i.quantity, 0)} items · ${formatPrice(toNumber(o.total))} · was ${STATUS_FROM_DB[o.status]}`,
      image: o.items[0]?.imageUrl,
      deletedAt: o.deletedAt!.toISOString(),
    })),
    ...messages.map((m) => ({
      key: `message:${m.id}`,
      kind: "message" as const,
      label: `Message from ${m.name}`,
      details: `${m.email} · “${m.message}”`,
      deletedAt: m.deletedAt!.toISOString(),
    })),
    ...media.map((m) => ({
      key: `${m.kind === "HERO" ? "hero-video" : "product-video"}:${m.id}`,
      kind: (m.kind === "HERO" ? "hero-video" : "product-video") as BinKind,
      label: m.kind === "HERO" ? "Hero video" : `${m.product?.name ?? "Product"} video`,
      details: m.name,
      video: m.url,
      deletedAt: m.deletedAt!.toISOString(),
    })),
  ]
  return items.sort((a, b) => b.deletedAt.localeCompare(a.deletedAt))
}

export async function binCount() {
  const counts = await Promise.all([
    db.product.count({ where: deleted }),
    db.collection.count({ where: deleted }),
    db.order.count({ where: deleted }),
    db.message.count({ where: deleted }),
    db.media.count({ where: deleted }),
    db.faq.count({ where: deleted }),
  ])
  return counts.reduce((a, b) => a + b, 0)
}

function parseKey(key: string) {
  const at = key.indexOf(":")
  return { kind: key.slice(0, at) as BinKind, id: key.slice(at + 1) }
}

const GONE = "This item is no longer in the recycle bin."

/** Put a binned item back where it was. Throws BinError when it can't go back. Returns its label. */
export async function restore(key: string) {
  const { kind, id } = parseKey(key)
  switch (kind) {
    case "product": {
      const product = await db.product.findFirst({ where: { id, ...deleted }, include: { collection: true } })
      if (!product) throw new BinError(GONE)
      if (product.collection.deletedAt) throw new BinError(`Restore the ${product.collection.label} collection first.`)
      await db.product.update({ where: { id }, data: { deletedAt: null } })
      await enforceFeaturedLimit()
      return product.name
    }
    case "collection": {
      const collection = await db.collection.findFirst({ where: { id, ...deleted } })
      if (!collection) throw new BinError(GONE)
      await db.$transaction([
        db.collection.update({ where: { id }, data: { deletedAt: null } }),
        db.product.updateMany({ where: { collectionId: id, deletedAt: collection.deletedAt }, data: { deletedAt: null } }),
      ])
      return `${collection.label} collection`
    }
    case "order": {
      const order = await db.order.findFirst({ where: { id, ...deleted } })
      if (!order) throw new BinError(GONE)
      await db.order.update({ where: { id }, data: { deletedAt: null } })
      return `Order ${order.id}`
    }
    case "message": {
      const message = await db.message.findFirst({ where: { id, ...deleted } })
      if (!message) throw new BinError(GONE)
      await db.message.update({ where: { id }, data: { deletedAt: null } })
      return `Message from ${message.name}`
    }
    case "faq": {
      const faq = await db.faq.findFirst({ where: { id, ...deleted } })
      if (!faq) throw new BinError(GONE)
      await db.faq.update({ where: { id }, data: { deletedAt: null } })
      return `FAQ “${faq.question}”`
    }
    case "hero-video":
    case "product-video": {
      const media = await db.media.findFirst({ where: { id, ...deleted }, include: { product: true } })
      if (!media) throw new BinError(GONE)
      if (media.kind === "PRODUCT" && (!media.product || media.product.deletedAt)) throw new BinError("Its product is no longer in the shop.")
      // The video now in its place goes to the bin, so nothing is lost.
      await db.$transaction([
        db.media.updateMany({ where: { kind: media.kind, productId: media.productId, deletedAt: null }, data: { deletedAt: new Date() } }),
        db.media.update({ where: { id }, data: { deletedAt: null } }),
        ...(media.productId ? [db.product.update({ where: { id: media.productId }, data: { videoMode: "CUSTOM" } })] : []),
      ])
      return media.kind === "HERO" ? "Hero video" : `${media.product!.name} video`
    }
    default:
      throw new BinError("Unknown item.")
  }
}

/** Delete one binned item for good (database record, then its unused Cloudinary files). */
export async function deleteForever(key: string) {
  const { kind, id } = parseKey(key)
  switch (kind) {
    case "product": {
      const product = await db.product.findFirst({ where: { id, ...deleted }, include: { images: true, media: true } })
      if (!product) throw new BinError(GONE)
      // Order lines keep their copy of the product (only their link to it is cleared).
      await db.product.delete({ where: { id } })
      await deleteUnusedFiles(product.images.map((i) => i.publicId), "image")
      await deleteUnusedFiles(product.media.map((m) => m.publicId), "video")
      return
    }
    case "collection": {
      const collection = await db.collection.findFirst({ where: { id, ...deleted } })
      if (!collection) throw new BinError(GONE)
      if (await db.product.count({ where: { collectionId: id, deletedAt: null } }))
        throw new BinError("Some products of this collection are back in the shop: move them to another collection first.")
      for (const product of await db.product.findMany({ where: { collectionId: id, ...deleted }, select: { id: true } })) await deleteForever(`product:${product.id}`)
      await db.collection.delete({ where: { id } })
      return
    }
    case "order": {
      const order = await db.order.findFirst({ where: { id, ...deleted }, include: { items: true } })
      if (!order) throw new BinError(GONE)
      await db.order.delete({ where: { id } })
      await deleteUnusedFiles(order.items.map((i) => i.imagePublicId), "image")
      return
    }
    case "message": {
      const { count } = await db.message.deleteMany({ where: { id, ...deleted } })
      if (!count) throw new BinError(GONE)
      return
    }
    case "faq": {
      const { count } = await db.faq.deleteMany({ where: { id, ...deleted } })
      if (!count) throw new BinError(GONE)
      return
    }
    case "hero-video":
    case "product-video": {
      const media = await db.media.findFirst({ where: { id, ...deleted } })
      if (!media) throw new BinError(GONE)
      await db.media.delete({ where: { id } })
      await deleteUnusedFiles([media.publicId], "video")
      return
    }
    default:
      throw new BinError("Unknown item.")
  }
}

/** Delete binned items for good: all of them, or those binned before `before`. Returns how many went. */
export async function emptyBin(before?: Date) {
  const where = before ? { deletedAt: { not: null, lt: before } } : deleted
  const [products, collections, orders, messages, media, faqs] = await Promise.all([
    db.product.findMany({ where, select: { id: true } }),
    db.collection.findMany({ where, select: { id: true } }),
    db.order.findMany({ where, select: { id: true } }),
    db.message.findMany({ where, select: { id: true } }),
    db.media.findMany({ where, select: { id: true, kind: true } }),
    db.faq.findMany({ where, select: { id: true } }),
  ])
  // Products before collections: a collection goes only once its products are gone.
  const keys = [
    ...products.map((p) => `product:${p.id}`),
    ...orders.map((o) => `order:${o.id}`),
    ...messages.map((m) => `message:${m.id}`),
    ...faqs.map((f) => `faq:${f.id}`),
    ...media.map((m) => `${m.kind === "HERO" ? "hero-video" : "product-video"}:${m.id}`),
    ...collections.map((c) => `collection:${c.id}`),
  ]
  let done = 0
  for (const key of keys) {
    try {
      await deleteForever(key)
      done++
    } catch (error) {
      if (!(error instanceof BinError)) throw error
    }
  }
  return done
}

/** Delete for good whatever has been in the bin longer than TRASH_DAYS. */
export function purgeExpired() {
  return emptyBin(new Date(Date.now() - TRASH_DAYS * 24 * 60 * 60 * 1000))
}
