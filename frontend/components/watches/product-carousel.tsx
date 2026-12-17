"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Icon } from "@/components/icons/icon"
import { usePreferences } from "@/components/providers/preferences"
import { cn } from "@/lib/utils"
import { ProductLightbox } from "./product-lightbox"

type Props = {
  name: string
  /** The product's own photos (three per watch). */
  images: string[]
  /**
   * "card": each photo links to `href`, with small arrows and dots.
   * "detail": larger, with thumbnails; clicking a photo opens it full screen.
   */
  variant?: "card" | "detail"
  href?: string
  priority?: boolean
}

/**
 * Swipeable photo carousel: native scroll-snap for touch and trackpads, smooth sliding with the
 * Previous / Next buttons, the dots or thumbnails and the arrow keys. Wraps around at both ends.
 */
export function ProductCarousel({ name, images, variant = "detail", href, priority }: Props) {
  const trackRef = useRef<HTMLUListElement>(null)
  const [index, setIndex] = useState(0)
  const [viewing, setViewing] = useState<number | null>(null)
  const { reducedMotion } = usePreferences()
  const count = images.length
  const card = variant === "card"

  // Photo a button scrolled to: the index stays on it until the slide arrives, so quick clicks add up.
  const sliding = useRef<number | null>(null)

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const onScroll = () => {
      const position = Math.abs(track.scrollLeft) / track.clientWidth
      if (sliding.current !== null) {
        if (Math.abs(position - sliding.current) > 0.02) return
        sliding.current = null
      }
      setIndex(Math.round(position))
    }
    // A swipe or wheel takes over from a button.
    const release = () => (sliding.current = null)
    track.addEventListener("scroll", onScroll, { passive: true })
    track.addEventListener("pointerdown", release, { passive: true })
    track.addEventListener("wheel", release, { passive: true })
    return () => {
      track.removeEventListener("scroll", onScroll)
      track.removeEventListener("pointerdown", release)
      track.removeEventListener("wheel", release)
    }
  }, [])

  const go = (next: number, instant = false) => {
    const track = trackRef.current
    if (!track) return
    const target = (next + count) % count
    const rtl = getComputedStyle(track).direction === "rtl"
    sliding.current = target
    track.scrollTo({ left: (rtl ? -1 : 1) * target * track.clientWidth, behavior: instant || reducedMotion ? "auto" : "smooth" })
    setIndex(target)
  }

  const photo = (src: string, i: number) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={`${name}, photo ${i + 1} of ${count}`}
      draggable={false}
      loading={i === 0 && priority ? "eager" : "lazy"}
      fetchPriority={i === 0 && priority ? "high" : undefined}
      decoding="async"
      className={cn(
        "product-photo size-full object-contain transition-transform duration-500",
        card ? "p-4 group-hover/slide:scale-[1.04]" : "p-[6%] group-hover/slide:scale-[1.03]",
      )}
    />
  )

  const arrow = (dir: -1 | 1) => (
    <button
      type="button"
      aria-label={dir < 0 ? "Previous photo" : "Next photo"}
      onClick={() => go(index + dir)}
      className={cn(
        "btn-icon btn-translucent-dark absolute top-1/2 z-[1] -translate-y-1/2 transition-[opacity,background] duration-300",
        dir < 0 ? "start-2 m:start-3" : "end-2 m:end-3",
        card &&
          "size-10 [&_svg]:size-3.5 [@media(hover:none)]:hidden [@media(hover:hover)]:size-8 [@media(hover:hover)]:[&_svg]:size-3 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/carousel:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100",
      )}
    >
      <Icon type={dir < 0 ? "movePrevious" : "moveNext"} className="rtl:-scale-x-100" />
    </button>
  )

  return (
    <div className="group/carousel">
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label={`${name} photos`}
        tabIndex={card ? -1 : 0}
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return
          e.preventDefault()
          const forward = (e.key === "ArrowRight") !== (getComputedStyle(e.currentTarget).direction === "rtl")
          go(index + (forward ? 1 : -1))
        }}
        className={cn("relative overflow-hidden bg-surface outline-offset-4", card ? "rounded-md" : "rounded-[1.25rem]")}
      >
        <ul
          ref={trackRef}
          className="flex aspect-square snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((src, i) => (
            <li
              key={src}
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              aria-hidden={i !== index}
              className="h-full w-full shrink-0 snap-center snap-always"
            >
              {card && href ? (
                <Link href={href} tabIndex={i === index ? 0 : -1} className="group/slide block size-full overflow-hidden">
                  {photo(src, i)}
                </Link>
              ) : (
                <button
                  type="button"
                  tabIndex={i === index ? 0 : -1}
                  aria-label={`View photo ${i + 1} of ${name} full screen`}
                  onClick={() => setViewing(i)}
                  className="group/slide block size-full cursor-zoom-in overflow-hidden"
                >
                  {photo(src, i)}
                </button>
              )}
            </li>
          ))}
        </ul>

        {count > 1 && (
          <>
            {arrow(-1)}
            {arrow(1)}
          </>
        )}

        {!card && (
          <button
            type="button"
            aria-label="View full screen"
            onClick={() => setViewing(index)}
            className="btn-icon btn-translucent-dark absolute end-3 bottom-3 z-[1] [&_svg]:size-3"
          >
            <Icon type="plus" />
          </button>
        )}

        {count > 1 && (
          <ul aria-label="Choose a photo" className={cn("absolute inset-x-0 z-[1] flex justify-center gap-0 [@media(hover:hover)]:gap-1.5", card ? "bottom-0 [@media(hover:hover)]:bottom-2" : "bottom-2 [@media(hover:hover)]:bottom-4")}>
            {images.map((src, i) => (
              <li key={src}>
                <button type="button" aria-label={`Show photo ${i + 1}`} aria-current={index === i} onClick={() => go(i)} className="flex h-8 items-center px-1.5 [@media(hover:hover)]:h-4 [@media(hover:hover)]:px-0.5">
                  <span
                    className={cn(
                      "block h-[3px] rounded-full transition-[width,background] duration-300",
                      index === i ? "w-6 bg-light-black" : "w-3 bg-light-black/25",
                    )}
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!card && count > 1 && (
        <ul aria-label="Thumbnails" className="mt-4 grid grid-cols-3 gap-3">
          {images.map((src, i) => (
            <li key={src}>
              <button
                type="button"
                aria-label={`Show photo ${i + 1}`}
                aria-current={index === i}
                onClick={() => go(i)}
                className={cn(
                  "block aspect-square w-full overflow-hidden rounded-xl bg-surface ring-offset-2 transition-shadow duration-300",
                  index === i ? "ring-2 ring-accent" : "ring-1 ring-grey hover:ring-mauve",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" loading="lazy" decoding="async" className="product-photo size-full object-contain p-2" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {!card && (
        <ProductLightbox
          name={name}
          images={images}
          index={viewing}
          onIndexChange={(i) => {
            setViewing(i)
            go(i, true)
          }}
          onClose={() => setViewing(null)}
        />
      )}
    </div>
  )
}
