import { getContact, listFaqs, listPolicies } from "@/lib/content"
import { db, toNumber } from "@/lib/db"

/** Every product shows up to this many photos (one per colour). */
export const PHOTOS_PER_WATCH = 6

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

/**
 * Everything the shop shows, for the frontend (GET /api/catalog): collections, products with their photos,
 * price, featured flag and video setting, the home page hero video, the FAQs, contact details and
 * policies. Anything in the recycle bin is left out.
 */
export async function catalogData() {
  const [collections, products, hero, faqs, contact, policies] = await Promise.all([
    db.collection.findMany({ where: { deletedAt: null }, orderBy: [{ position: "asc" }, { createdAt: "asc" }] }),
    db.product.findMany({
      where: { deletedAt: null, collection: { deletedAt: null } },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      include: {
        images: { orderBy: { position: "asc" } },
        media: { where: { kind: "PRODUCT", deletedAt: null }, orderBy: { createdAt: "desc" }, take: 1 },
      },
    }),
    db.media.findFirst({ where: { kind: "HERO", deletedAt: null }, orderBy: { createdAt: "desc" } }),
    listFaqs(),
    getContact(),
    listPolicies(),
  ])
  return {
    collections: collections.map((c) => ({ id: c.id, label: c.label, tagline: c.tagline, builtIn: c.builtIn })),
    products: products.map((p) => {
      const video = p.videoMode === "CUSTOM" ? p.media[0] : undefined
      const price = toNumber(p.price)
      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        tagline: p.tagline,
        description: p.description,
        collectionId: p.collectionId,
        price: price > 0 ? price : null,
        featured: p.featured,
        builtIn: p.builtIn,
        images: p.images.map((i) => ({ url: i.url, colourName: i.colourName })),
        videoMode: p.videoMode,
        video: video ? { url: video.url, mimeType: video.mimeType } : null,
      }
    }),
    hero: hero ? { url: hero.url, mimeType: hero.mimeType, name: hero.name } : null,
    faqs: faqs.map(({ id, question, answer }) => ({ id, question, answer })),
    contact,
    policies,
  }
}

export type CatalogData = Awaited<ReturnType<typeof catalogData>>
