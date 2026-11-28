import { HeroMediaOverlay, type HeroRollerItem } from "@/components/sections/hero-media-overlay"
import { PushBottom } from "@/components/sections/push-bottom"
import { getCatalog } from "@/lib/catalog"
import { featuredWatches, findWatch } from "@/lib/catalog-shared"
import { ROUTES } from "@/lib/site"
import { heroVideo } from "@/lib/videos"
import { type Watch, watchPath } from "@/lib/watches"

/** Hero (Featured): the admin features at most 3 products, shown as one row of cards. */
const MAX_FEATURED = 3
const BANNER = ["resident-classic", "marz-orient", "resident-edge", "kd-dadz-onyx", "resident-icon"]

/**
 * Homepage: sticky hero (the uploaded hero video, or the first featured watch's photo) that rolls into the
 * watches featured in the admin, then the collection banner.
 */
export async function HomePage() {
  const catalog = await getCatalog()
  const featured = featuredWatches(catalog)
  const heroWatch = featured[0] ?? catalog.watches[0]
  const video = await heroVideo()

  const cards: HeroRollerItem[] = featured.slice(0, MAX_FEATURED).map((watch) => ({
    id: watch.slug,
    href: watchPath(watch.slug),
    kicker: watch.kicker,
    title: watch.name,
    image: watch.image,
    imageAlt: watch.name,
  }))

  const banner = BANNER.map((slug) => findWatch(catalog, slug))
    .filter((watch): watch is Watch => Boolean(watch))
    .map((watch) => ({ src: watch.image, alt: watch.name, name: watch.name, kicker: watch.kicker, href: watchPath(watch.slug) }))

  return (
    <main id="main">
      {heroWatch && (
        <HeroMediaOverlay
          kicker={heroWatch.kicker}
          title={heroWatch.name}
          ctaLabel="Discover more"
          ctaHref={watchPath(heroWatch.slug)}
          image={heroWatch.image}
          imageAlt={heroWatch.name}
          video={video}
          items={cards}
        />
      )}

      <PushBottom
        kicker="Marz watches"
        title="The Marz collection"
        link={{ label: "Continue", href: ROUTES.collection, ariaLabel: "Discover more - The Marz collection" }}
        images={banner}
      />
    </main>
  )
}
