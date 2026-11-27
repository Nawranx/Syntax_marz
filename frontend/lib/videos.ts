import "server-only"
import { statSync } from "node:fs"
import { join } from "node:path"
import type { RevealVideo } from "@/components/watch-page/scroll-zoom-reveal"
import { db } from "@/lib/db"

const VIDEOS = join(process.cwd(), "public", "videos")

/** Files smaller than this are empty or still being written: the photo film is shown instead. */
const MIN_BYTES = 100_000

function ready(file: string) {
  try {
    return statSync(join(VIDEOS, file)).size >= MIN_BYTES
  } catch {
    return false
  }
}

/** Real footage plays in slow motion; the generated films are already slow. */
const FOOTAGE_RATE = 0.6

export type VideoSource = "uploaded" | "footage" | "generated" | "off" | "none"

/** The built-in film for a product (real footage first, then the one generated from its photos). */
function defaultVideo(slug: string): { video?: RevealVideo; source: VideoSource } {
  if (ready(`${slug}.mp4`)) return { video: { src: `/videos/${slug}.mp4`, type: "video/mp4", rate: FOOTAGE_RATE }, source: "footage" }
  if (ready(`${slug}.webm`)) return { video: { src: `/videos/${slug}.webm`, type: "video/webm", rate: 1 }, source: "generated" }
  return { source: "none" }
}

/**
 * Product video of a watch and where it comes from: a video uploaded in the admin (on Cloudinary) first,
 * then real footage `public/videos/<slug>.mp4`, then the film generated from the photos
 * `public/videos/<slug>.webm`. A video turned off in the admin stays off.
 */
export async function productVideoInfo(slug: string): Promise<{ video?: RevealVideo; source: VideoSource }> {
  const product = await db.product.findUnique({
    where: { slug },
    select: { videoMode: true, media: { where: { kind: "PRODUCT", deletedAt: null }, orderBy: { createdAt: "desc" }, take: 1 } },
  })
  if (product?.videoMode === "OFF") return { source: "off" }
  const uploaded = product?.videoMode === "CUSTOM" ? product.media[0] : undefined
  if (uploaded) return { video: { src: uploaded.url, type: uploaded.mimeType, rate: FOOTAGE_RATE }, source: "uploaded" }
  return defaultVideo(slug)
}

/** Video info for many products in one query (the admin Media page). */
export async function productVideoInfos(slugs: string[]) {
  const products = await db.product.findMany({
    where: { slug: { in: slugs } },
    select: { slug: true, videoMode: true, media: { where: { kind: "PRODUCT", deletedAt: null }, orderBy: { createdAt: "desc" }, take: 1 } },
  })
  return new Map(
    slugs.map((slug) => {
      const product = products.find((p) => p.slug === slug)
      if (product?.videoMode === "OFF") return [slug, { source: "off" as VideoSource }]
      const uploaded = product?.videoMode === "CUSTOM" ? product.media[0] : undefined
      if (uploaded) return [slug, { video: { src: uploaded.url, type: uploaded.mimeType, rate: FOOTAGE_RATE }, source: "uploaded" as VideoSource }]
      return [slug, defaultVideo(slug)]
    }),
  )
}

export async function productVideo(slug: string) {
  return (await productVideoInfo(slug)).video
}

/** Home page hero video, uploaded in the admin (the hero shows its photo when there is none). */
export async function heroVideo() {
  const hero = await db.media.findFirst({ where: { kind: "HERO", deletedAt: null }, orderBy: { createdAt: "desc" } })
  return hero ? { src: hero.url, type: hero.mimeType, name: hero.name } : undefined
}
