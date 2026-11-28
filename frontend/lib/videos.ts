import "server-only"
import type { RevealVideo } from "@/components/watch-page/scroll-zoom-reveal"
import { type CatalogData, getCatalogData } from "@/lib/catalog"
import defaults from "@/lib/data/videos.json"

/** Default film per product in public/videos (listed at build time by scripts/video-manifest.mjs). */
const DEFAULTS = defaults as Record<string, "mp4" | "webm">

/** Real footage plays in slow motion; the generated films are already slow. */
const FOOTAGE_RATE = 0.6

export type VideoSource = "uploaded" | "footage" | "generated" | "off" | "none"

/**
 * Product video of a watch and where it comes from: a video uploaded in the admin (on Cloudinary) first,
 * then real footage `public/videos/<slug>.mp4`, then the film generated from the photos
 * `public/videos/<slug>.webm`. A video turned off in the admin stays off.
 */
export function videoInfoFrom(data: CatalogData, slug: string): { video?: RevealVideo; source: VideoSource } {
  const product = data.products.find((p) => p.slug === slug)
  if (product?.videoMode === "OFF") return { source: "off" }
  if (product?.videoMode === "CUSTOM" && product.video)
    return { video: { src: product.video.url, type: product.video.mimeType, rate: FOOTAGE_RATE }, source: "uploaded" }
  if (DEFAULTS[slug] === "mp4") return { video: { src: `/videos/${slug}.mp4`, type: "video/mp4", rate: FOOTAGE_RATE }, source: "footage" }
  if (DEFAULTS[slug] === "webm") return { video: { src: `/videos/${slug}.webm`, type: "video/webm", rate: 1 }, source: "generated" }
  return { source: "none" }
}

export async function productVideo(slug: string) {
  return videoInfoFrom(await getCatalogData(), slug).video
}

/** Home page hero video, uploaded in the admin (the hero shows its photo when there is none). */
export async function heroVideo() {
  const { hero } = await getCatalogData()
  return hero ? { src: hero.url, type: hero.mimeType, name: hero.name } : undefined
}
