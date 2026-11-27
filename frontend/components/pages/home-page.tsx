import { HeroMediaOverlay, type HeroRollerItem } from "@/components/sections/hero-media-overlay"
import { PushBottom } from "@/components/sections/push-bottom"
import { ROUTES } from "@/lib/site"
import { getWatch, type Watch, WATCH_COLLECTIONS, watchPath } from "@/lib/watches"

function pick(slugs: string[]) {
  return slugs.map((slug) => getWatch(slug)).filter((watch): watch is Watch => Boolean(watch))
}

const HERO_WATCH = getWatch("marz-onyx") ?? WATCH_COLLECTIONS[0]

/** One featured watch per line, shown as cards at the end of the hero. */
const FEATURED: HeroRollerItem[] = pick(["marz-jubilee", "resident-elite", "kd-dadz-prime"]).map((watch) => ({
  id: watch.slug,
  href: watchPath(watch.slug),
  kicker: watch.kicker,
  title: watch.name,
  image: watch.image,
  imageAlt: watch.name,
}))

const BANNER_IMAGES = pick(["resident-classic", "marz-orient", "resident-edge", "kd-dadz-onyx", "resident-icon"]).map(
  (watch) => ({ src: watch.image, alt: watch.name, name: watch.name, kicker: watch.kicker, href: watchPath(watch.slug) }),
)

/** Homepage: sticky hero that rolls into featured cards, then the collection banner. */
export function HomePage() {
  return (
    <main id="main">
      {HERO_WATCH && (
        <HeroMediaOverlay
          kicker={HERO_WATCH.kicker}
          title={HERO_WATCH.name}
          ctaLabel="Discover more"
          ctaHref={watchPath(HERO_WATCH.slug)}
          image={HERO_WATCH.image}
          imageAlt={HERO_WATCH.name}
          items={FEATURED}
        />
      )}

      <PushBottom
        kicker="Marz watches"
        title="The Marz collection"
        link={{ label: "Continue", href: ROUTES.collection, ariaLabel: "Discover more - The Marz collection" }}
        images={BANNER_IMAGES}
      />
    </main>
  )
}
