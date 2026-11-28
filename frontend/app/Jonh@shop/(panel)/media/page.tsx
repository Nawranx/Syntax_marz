import type { Metadata } from "next"
import { MediaManager, type ProductMedia } from "@/components/admin/media-manager"
import { getFreshCatalog, getFreshCatalogData } from "@/lib/catalog"
import { videoInfoFrom } from "@/lib/videos"

export const metadata: Metadata = { title: "Media" }

export default async function AdminMediaPage() {
  const [{ watches }, data] = await Promise.all([getFreshCatalog(), getFreshCatalogData()])
  const products: ProductMedia[] = watches.map((w) => {
    const { video, source } = videoInfoFrom(data, w.slug)
    return { slug: w.slug, name: w.name, kicker: w.kicker, image: w.image, source, video: video && { src: video.src, type: video.type } }
  })
  const hero = data.hero && { src: data.hero.url, type: data.hero.mimeType, name: data.hero.name }
  return <MediaManager hero={hero} products={products} />
}
