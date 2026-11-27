import { Icon } from "@/components/icons/icon"
import { whatsappOrderUrl } from "@/lib/order"
import { cn } from "@/lib/utils"
import type { Watch } from "@/lib/watches"

type Props = {
  watch: Watch
  /** Colour to order, 1-based. */
  colour?: number
  /**
   * "primary": Rose Gold, the one main action of a screen (product page).
   * "secondary": outlined, for grids where every card has one (brand v2: one Rose Gold button per screen).
   */
  variant?: "primary" | "secondary"
  className?: string
}

/** "Order Now" pill: opens WhatsApp in a new tab with an order message for this watch (and colour). */
export function OrderButton({ watch, colour, variant = "primary", className }: Props) {
  return (
    <a
      href={whatsappOrderUrl(watch, colour)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Order the ${watch.name} on WhatsApp`}
      className={cn(
        "btn btn-filled inline-flex items-center gap-2 text-sm [&_svg]:size-4",
        variant === "primary" ? "btn-dark" : "btn-light",
        className,
      )}
    >
      <Icon type="whatsapp" />
      Order Now
    </a>
  )
}
