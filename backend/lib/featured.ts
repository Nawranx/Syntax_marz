import { db } from "@/lib/db"

/** Hero (Featured): at most this many products at once. */
export const MAX_FEATURED = 3

/**
 * Feature a product or stop featuring it. Featuring a fourth replaces the one featured longest ago, so the
 * home page Hero always shows at most MAX_FEATURED. Returns the products that were un-featured to make room.
 */
export async function setFeatured(productId: string, on: boolean) {
  await db.product.update({ where: { id: productId }, data: on ? { featured: true, featuredAt: new Date() } : { featured: false, featuredAt: null } })
  return on ? enforceFeaturedLimit(productId) : []
}

/** Keep only the MAX_FEATURED most recently featured products (never removing `keepId`). */
export async function enforceFeaturedLimit(keepId?: string) {
  const featured = await db.product.findMany({
    where: { featured: true, deletedAt: null },
    orderBy: [{ featuredAt: { sort: "desc", nulls: "last" } }, { position: "asc" }],
    select: { id: true, name: true },
  })
  const keep = keepId ? [featured.find((p) => p.id === keepId), ...featured.filter((p) => p.id !== keepId)] : featured
  const extra = keep.filter((p): p is { id: string; name: string } => Boolean(p)).slice(MAX_FEATURED)
  if (extra.length) await db.product.updateMany({ where: { id: { in: extra.map((p) => p.id) } }, data: { featured: false, featuredAt: null } })
  return extra.map((p) => p.name)
}
