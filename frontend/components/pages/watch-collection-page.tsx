import { SubNavigation } from "@/components/navigation/sub-navigation"
import { CraftRise } from "@/components/watch-page/craft-rise"
import { type FurtherCard, GoFurther } from "@/components/watch-page/go-further"
import { NextChapter } from "@/components/watch-page/next-chapter"
import { ScrollZoomReveal } from "@/components/watch-page/scroll-zoom-reveal"
import { StyleProvider } from "@/components/watch-page/style-context"
import { StyleExplorer } from "@/components/watch-page/style-explorer"
import { StyleGallery } from "@/components/watch-page/style-gallery"
import { WatchCover } from "@/components/watch-page/watch-cover"
import { type Catalog, watchesIn } from "@/lib/catalog-shared"
import { localPath, ROUTES } from "@/lib/site"
import { productVideo } from "@/lib/videos"
import { type Watch, watchPath } from "@/lib/watches"

const SIMILAR_COUNT = 4

/** Watches for the "Similar watches" cards: the same collection first, then the other collections in turn. */
function similarTo(catalog: Catalog, watch: Watch) {
  const sameLine = watchesIn(catalog, watch.line).filter((w) => w.slug !== watch.slug)
  const otherLines = catalog.collections.filter((c) => c.id !== watch.line).map((c) => watchesIn(catalog, c.id))
  const others = Array.from({ length: Math.max(0, ...otherLines.map((w) => w.length)) }, (_, i) => otherLines.map((w) => w[i]))
    .flat()
    .filter((w): w is Watch => Boolean(w))
  return [...sameLine, ...others].slice(0, SIMILAR_COUNT)
}

/**
 * Product page, following the reference's model page (videos left out), with only this watch's own
 * photos, one per colour: cover → product video opening from a pill to full screen as you scroll → every colour in a roller →
 * craft section with the watch rising → model card with drag to explore and
 * Order Now → similar watches → next watch.
 */
export async function WatchCollectionPage({ watch, catalog }: { watch: Watch; catalog: Catalog }) {
  const all = catalog.watches
  const video = await productVideo(watch.slug)
  const count = watch.images.length
  const image = (n: number) => watch.images[(n - 1) % count]
  const colour = (n: number) => watch.colours[(n - 1) % count]

  const index = all.findIndex((w) => w.slug === watch.slug)
  const total = all.length
  const prev = total > 1 ? all[(index - 1 + total) % total] : undefined
  const next = total > 1 ? all[(index + 1) % total] : undefined

  const similar: FurtherCard[] = similarTo(catalog, watch).map((w) => ({
    title: w.name,
    text: w.story.intro,
    href: localPath(watchPath(w.slug)),
    image: w.image,
  }))

  return (
    <StyleProvider>
      <SubNavigation
        heading={watch.name}
        items={watchesIn(catalog, watch.line).map((w) => ({ label: w.name, href: watchPath(w.slug), image: w.image }))}
        actions={[
          { label: "Get in touch", href: ROUTES.getInTouch, ariaLabel: "Get in touch" },
          { label: "Your wishlist", href: ROUTES.wishlist, ariaLabel: "Your wishlist" },
        ]}
        back={{ label: "All watches", href: ROUTES.collection, ariaLabel: "All Marz watches" }}
      />
      <main id="main">
        <WatchCover watch={watch} />
        <ScrollZoomReveal
          video={video}
          images={watch.images}
          alt={`${watch.name} in motion`}
          leftText={watch.kicker}
          rightText="In motion"
        />
        <StyleGallery name={watch.name} images={watch.images} colours={watch.colours} />
        <CraftRise
          heading={watch.story.craft.heading}
          text={watch.story.craft.text}
          image={image(4)}
          alt={`${watch.name}, ${colour(4)}`}
          cta={{ label: "Choose your colour", href: "#explore" }}
        />
        <StyleExplorer watch={watch} prev={prev} next={next} />
        {similar.length > 0 && <GoFurther heading="Similar watches" cards={similar} />}
        {next && <NextChapter title={next.name} href={localPath(watchPath(next.slug))} />}
      </main>
    </StyleProvider>
  )
}
