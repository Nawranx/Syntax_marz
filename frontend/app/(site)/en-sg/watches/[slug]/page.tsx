import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { WatchCollectionPage } from "@/components/pages/watch-collection-page"
import { getCatalog } from "@/lib/catalog"
import { findWatch } from "@/lib/catalog-shared"

type Props = { params: Promise<{ slug: string }> }

/** Products in the database are prerendered; ones added later render on their first visit. */
export async function generateStaticParams() {
  return (await getCatalog()).watches.map((w) => ({ slug: w.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const watch = findWatch(await getCatalog(), slug)
  if (!watch) return { title: "Watch" }
  return {
    title: watch.name,
    description: watch.description,
    openGraph: { title: watch.name, description: watch.description, images: [watch.image] },
  }
}

export default async function WatchCollectionRoute({ params }: Props) {
  const { slug } = await params
  const catalog = await getCatalog()
  const watch = findWatch(catalog, slug)
  if (!watch) notFound()
  return <WatchCollectionPage key={watch.slug} watch={watch} catalog={catalog} />
}
