"use client"

import { Icon } from "@/components/icons/icon"
import { useFavourites } from "@/lib/favourites"
import { cn } from "@/lib/utils"
import { styleId, type Watch } from "@/lib/watches"

type Props = {
  watch: Watch
  /** "icon": round glass button. "pill": glass pill with text. "link": heart and text, like a text link. */
  variant?: "icon" | "pill" | "link"
  className?: string
}

/** Heart toggle that saves the watch to the wishlist (stored on this device). */
export function FavouriteButton({ watch, variant = "icon", className }: Props) {
  const favourites = useFavourites()
  const id = styleId(watch.slug, 1)
  const saved = favourites.has(id)
  const text = saved ? "In favourites" : "Add to favourites"

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={variant === "icon" ? `${text}: ${watch.name}` : undefined}
      title={variant === "icon" ? text : undefined}
      onClick={() => favourites.toggle(id)}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2",
        variant === "icon" && "btn-icon btn-light [&_svg]:size-4",
        variant === "pill" && "btn btn-filled btn-light px-5 text-sm [&_svg]:size-4",
        variant === "link" &&
          "legend100 -my-2 min-h-9 cursor-pointer py-2 font-bold text-accent decoration-rose-gold underline-offset-4 hover:underline [&_svg]:size-3.5 [&_svg]:transition-transform [&_svg]:duration-300 hover:[&_svg]:scale-125",
        className,
      )}
    >
      <Icon type={saved ? "heartFull" : "heart"} />
      {variant !== "icon" && text}
    </button>
  )
}
