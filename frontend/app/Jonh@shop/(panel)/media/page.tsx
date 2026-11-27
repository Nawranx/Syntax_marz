import type { Metadata } from "next"
import { MediaManager, type ProductMedia } from "@/components/admin/media-manager"
import { getCatalog } from "@/lib/catalog"
import { heroVideo, productVideoInfos } from "@/lib/videos"

export const metadata: Metadata = { title: "Media" }

export default async function AdminMediaPage() {
  const [{ watches }, hero] = await Promise.all([getCatalog(), heroVideo()])
  const infos = await productVideoInfos(watches.map((w) => w.slug))
  const products: ProductMedia[] = watches.map((w) => {
    const { video, source } = infos.get(w.slug) ?? { source: "none" as const }
    return { slug: w.slug, name: w.name, kicker: w.kicker, image: w.image, source, video: video && { src: video.src, type: video.type } }
  })
  return <MediaManager hero={hero ?? null} products={products} />
}
