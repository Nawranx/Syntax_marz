import "server-only"
import { existsSync } from "node:fs"
import { join } from "node:path"
import type { RevealVideo } from "@/components/watch-page/scroll-zoom-reveal"

const VIDEOS = join(process.cwd(), "public", "videos")

/** Real footage plays in slow motion; the generated films are already slow. */
const FOOTAGE_RATE = 0.6

/**
 * Product video of a watch, for the scroll zoom reveal: real footage `public/videos/<slug>.mp4` first, then
 * the film generated from the photos (`scripts/generate-product-videos.py`) `public/videos/<slug>.webm`.
 */
export function productVideo(slug: string): RevealVideo | undefined {
  if (existsSync(join(VIDEOS, `${slug}.mp4`))) return { src: `/videos/${slug}.mp4`, type: "video/mp4", rate: FOOTAGE_RATE }
  if (existsSync(join(VIDEOS, `${slug}.webm`))) return { src: `/videos/${slug}.webm`, type: "video/webm", rate: 1 }
  return undefined
}
