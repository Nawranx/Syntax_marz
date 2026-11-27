import "server-only"
import { statSync } from "node:fs"
import { join } from "node:path"
import type { RevealVideo } from "@/components/watch-page/scroll-zoom-reveal"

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

/**
 * Product video of a watch, for the scroll zoom reveal: real footage `public/videos/<slug>.mp4` first, then
 * the film generated from the photos (`scripts/generate-product-videos.py`) `public/videos/<slug>.webm`.
 */
export function productVideo(slug: string): RevealVideo | undefined {
  if (ready(`${slug}.mp4`)) return { src: `/videos/${slug}.mp4`, type: "video/mp4", rate: FOOTAGE_RATE }
  if (ready(`${slug}.webm`)) return { src: `/videos/${slug}.webm`, type: "video/webm", rate: 1 }
  return undefined
}
