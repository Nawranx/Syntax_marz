import Link from "next/link"
import { SpotlightCard } from "@/components/motion/spotlight-card"
import { localPath } from "@/lib/site"
import { type Watch, watchPath } from "@/lib/watches"
import { cn } from "@/lib/utils"
import { FavouriteButton } from "./favourite-button"
import { AddToCart } from "@/components/cart/add-to-cart"
import { DiscountBadge, PriceTag, StockNote } from "./price-tag"
import { ProductCarousel } from "./product-carousel"

/**
 * Product card: a boxed Porcelain card with the watch's photos in a small carousel, line, name, short
 * description, price, "Add to Cart" and favourites; fixed text heights so cards in a row line up. On hover the card
 * lifts with a Rose Gold light following the pointer (SpotlightCard).
 */
export function WatchCard({ watch, className, priority }: { watch: Watch; className?: string; priority?: boolean }) {
  const href = localPath(watchPath(watch.slug))
  return (
    <SpotlightCard className={cn("h-full", className)}>
      <article className="relative flex h-full flex-col overflow-hidden rounded-xl bg-white ring-1 ring-grey/40">
        <div className="relative p-2">
          <DiscountBadge percent={watch.discountPercent} className="absolute start-4 top-4 z-10 px-2.5 py-1 text-xs shadow-sm" />
          <ProductCarousel variant="card" name={watch.name} images={watch.images} href={href} priority={priority} />
        </div>
        <div className="flex flex-1 flex-col border-t border-grey/30 px-3.5 pt-3 pb-3.5 m:px-4 m:pb-4">
          <Link href={href} className="block flex-1">
            <span className="surtitle50 mb-1 block text-kicker">{watch.kicker}</span>
            <span className="headline30 block leading-tight underline-offset-4 [@media(hover:hover)]:group-hover/card:underline">
              {watch.name}
            </span>
            <span className="legend100 mt-1 line-clamp-2 block min-h-[2.75em] text-dark-grey">{watch.tagline}</span>
            <span className="mt-2 flex min-h-6 flex-wrap items-center justify-between gap-x-2">
              <PriceTag watch={watch} />
              <StockNote watch={watch} />
            </span>
          </Link>
          {/* Narrow two-column phone cards: the button takes the full row and the heart sits on the photo. */}
          <div className="z-20 mt-3 flex items-center gap-2 s:relative">
            <AddToCart
              watch={watch}
              variant="secondary"
              className="min-w-0 flex-1 [&_.btn]:text-[0.6875rem] [&_.btn]:tracking-[0.06em] [&_.btn]:[--gap:0.375rem] [&_.btn]:[--padding:0.75rem] [&_svg]:size-3.5 max-s:[&.btn]:text-[0.6875rem] max-s:[&.btn]:tracking-[0.04em] max-s:[&.btn]:[--gap:0.375rem] max-s:[&.btn]:[--padding:0.5rem]"
            />
            <FavouriteButton watch={watch} className="max-s:absolute max-s:end-4 max-s:top-4 max-s:z-20" />
          </div>
        </div>
      </article>
    </SpotlightCard>
  )
}
