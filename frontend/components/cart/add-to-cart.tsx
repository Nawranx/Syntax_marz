"use client"

import { useEffect, useState } from "react"
import { Check, Minus, Plus } from "lucide-react"
import { BrandIcon } from "@/components/icons/brand-icon"
import { OrderButton } from "@/components/watches/order-button"
import { MAX_QUANTITY, useCart } from "@/lib/cart"
import { cn } from "@/lib/utils"
import type { Watch } from "@/lib/watches"

type Props = {
  watch: Watch
  /** Colour to add (1-based). */
  colour?: number
  /** Show the quantity stepper (product page); cards add one at a time. */
  withQuantity?: boolean
  variant?: "primary" | "secondary"
  className?: string
}

/**
 * Add to Cart: optional quantity stepper, then the button, which turns into "Added" for a moment. Watches
 * without a price can't go in the cart: they offer a WhatsApp enquiry instead.
 */
export function AddToCart({ watch, colour = 1, withQuantity, variant = "primary", className }: Props) {
  const { add } = useCart()
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)

  useEffect(() => {
    if (!added) return
    const timer = window.setTimeout(() => setAdded(false), 1600)
    return () => window.clearTimeout(timer)
  }, [added])

  if (!watch.price) {
    return <OrderButton watch={watch} colour={colour} variant="secondary" label="Ask for price" className={className} />
  }
  const max = Math.min(MAX_QUANTITY, watch.stock ?? MAX_QUANTITY)
  if (max <= 0) {
    return (
      <button type="button" disabled className={cn("btn btn-filled btn-light min-w-0 flex-1 cursor-not-allowed text-sm opacity-60", className)}>
        Out of stock
      </button>
    )
  }

  return (
    <div className={cn("flex min-w-0 items-center gap-2", className)}>
      {withQuantity && (
        <div role="group" aria-label="Quantity" className="flex h-[var(--btn-height)] shrink-0 items-center rounded-full bg-white ring-1 ring-grey/60">
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={quantity <= 1}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="grid size-10 place-items-center rounded-full text-bordeaux transition-colors hover:bg-another-light-grey disabled:opacity-35 [&_svg]:size-4"
          >
            <Minus strokeWidth={1.75} />
          </button>
          <output aria-live="polite" className="w-7 text-center text-sm font-bold tabular-nums">
            {quantity}
          </output>
          <button
            type="button"
            aria-label="Increase quantity"
            disabled={quantity >= max}
            onClick={() => setQuantity((q) => Math.min(max, q + 1))}
            className="grid size-10 place-items-center rounded-full text-bordeaux transition-colors hover:bg-another-light-grey disabled:opacity-35 [&_svg]:size-4"
          >
            <Plus strokeWidth={1.75} />
          </button>
        </div>
      )}
      <button
        type="button"
        aria-label={`Add ${watch.name} to the cart`}
        onClick={() => {
          add(watch.slug, colour, withQuantity ? quantity : 1)
          setAdded(true)
          setQuantity(1)
        }}
        className={cn(
          "btn btn-filled min-w-0 flex-1 gap-2 text-sm [&_svg]:size-4 [&_svg]:shrink-0",
          variant === "primary" ? "btn-dark" : "btn-light",
        )}
      >
        {added ? <Check strokeWidth={2} /> : <BrandIcon type="bag" />}
        <span className="truncate">{added ? "Added" : "Add to Cart"}</span>
      </button>
    </div>
  )
}
