/**
 * Lists the default product videos in public/videos (real footage <slug>.mp4, or the film generated from the
 * photos <slug>.webm) into lib/data/videos.json. The server reads that list instead of the disk, because on
 * Vercel files in public/ are served by the CDN and are not on the server's disk.
 * Runs before every build; run it by hand (`bun run videos:manifest`) after adding or removing a video.
 */
import { readdirSync, statSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const DIR = "public/videos"
const OUT = "lib/data/videos.json"
/** Smaller files are empty or still being written. */
const MIN_BYTES = 100_000

const videos = {}
for (const file of readdirSync(DIR).sort()) {
  const match = file.match(/^(.+)\.(mp4|webm)$/)
  if (!match || statSync(join(DIR, file)).size < MIN_BYTES) continue
  const [, slug, ext] = match
  // Real footage wins over the generated film.
  if (ext === "mp4" || !videos[slug]) videos[slug] = ext
}
writeFileSync(OUT, `${JSON.stringify(videos, null, 1)}\n`)
console.log(`${OUT}: ${Object.keys(videos).length} product videos`)
