import { formatPrice } from "@/lib/money"
import { cn } from "@/lib/utils"
import type { Watch } from "@/lib/watches"

/** Watches left at or below which the site says "Only N left". */
export const LOW_STOCK = 5

/**
 * Price as set in the admin: the selling price, and with a discount the old price crossed out and "-N%".
 * Nothing when the price is hidden (Show price off): those watches are ordered by asking on WhatsApp.
 */
export function PriceTag({ watch, size = "card", className }: { watch: Watch; size?: "card" | "page"; className?: string }) {
  if (!watch.price) return null
  const page = size === "page"
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2 gap-y-1", className)}>
      <span className={cn("font-bold text-light-black tabular-nums", page ? "text-3xl text-bordeaux" : "text-base", watch.discountPercent && "text-bordeaux")}>
        {formatPrice(watch.price)}
      </span>
      {watch.originalPrice ? (
        <>
          <s className={cn("text-dark-grey tabular-nums", page ? "text-lg" : "text-sm")}>{formatPrice(watch.originalPrice)}</s>
          <DiscountBadge percent={watch.discountPercent} className={page ? "text-xs" : undefined} />
        </>
      ) : null}
    </span>
  )
}

/** "-20%" pill. */
export function DiscountBadge({ percent, className }: { percent?: number; className?: string }) {
  if (!percent) return null
  return (
    <span className={cn("rounded-full bg-bordeaux px-2 py-0.5 text-[0.6875rem] font-bold tracking-[0.04em] text-white tabular-nums", className)}>
      -{percent}%
    </span>
  )
}

/** "Out of stock" or "Only 3 left" (nothing when stock isn't tracked or there's plenty). */
export function StockNote({ watch, className }: { watch: Watch; className?: string }) {
  if (watch.stock === null || watch.stock === undefined || !watch.price) return null
  if (watch.stock === 0) return <span className={cn("text-xs font-bold text-[#a3242f]", className)}>Out of stock</span>
  if (watch.stock <= LOW_STOCK) return <span className={cn("text-xs font-bold text-[#9a5b12]", className)}>Only {watch.stock} left</span>
  return null
}
