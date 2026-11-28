"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import { Icon } from "@/components/icons/icon"
import { SlideUp } from "@/components/motion/slide-up"
import { PriceTag, StockNote } from "@/components/watches/price-tag"
import { FavouriteButton } from "@/components/watches/favourite-button"
import { AddToCart } from "@/components/cart/add-to-cart"
import { localPath, ROUTES } from "@/lib/site"
import { cn } from "@/lib/utils"
import { type Watch, watchPath } from "@/lib/watches"
import { usePreferences } from "@/components/providers/preferences"
import { useWatchStyle } from "./style-context"

const AUTOPLAY_MS = 2800
const DRAG_STEP_PX = 60

type Neighbour = { name: string; slug: string }

/**
 * The reference's model card with its "drag to explore" viewer, applied to colours: drag (or use the
 * swatches / arrow keys) to switch colours; it plays through them by itself until paused or touched.
 * Beside it: favourites, name, spec, the colour, Order Now for that colour and previous / next watch.
 */
export function StyleExplorer({ watch, prev, next }: { watch: Watch; prev?: Neighbour; next?: Neighbour }) {
  const { style, setStyle, playing, setPlaying } = useWatchStyle()
  const { reducedMotion } = usePreferences()
  const sectionRef = useRef<HTMLElement>(null)
  const [inView, setInView] = useState(false)
  const drag = useRef<number | null>(null)
  const count = watch.images.length
  const autoplay = playing && inView && !reducedMotion && count > 1

  const step = (delta: number) => setStyle(((style - 1 + delta + count) % count) + 1)

  useEffect(() => {
    const node = sectionRef.current
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.4 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!autoplay) return
    const timer = window.setTimeout(() => setStyle((style % count) + 1), AUTOPLAY_MS)
    return () => window.clearTimeout(timer)
  }, [autoplay, style, count, setStyle])

  return (
    <section
      ref={sectionRef}
      id="explore"
      aria-label={`${watch.name} colours`}
      className="full-grid scroll-mt-20 bg-surface py-[clamp(3rem,7vw,6rem)]"
    >
      <div className="col-[main] grid items-center gap-8 l:grid-cols-[1fr_2fr_1fr]">
        <SlideUp className="order-2 l:order-1">
          <FavouriteButton watch={watch} variant="link" className="mb-4" />
          <h2 className="headline50 mb-2 text-light-black">{watch.name}</h2>
          <p className="body40 mb-4 font-light text-dark-grey m:text-lg">{watch.story.spec}</p>
          {watch.price ? (
            <p className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
              <PriceTag watch={watch} size="page" />
              <StockNote watch={watch} className="text-sm" />
            </p>
          ) : null}
          <p className="legend100 mb-6 text-light-black" aria-live="polite">
            <span className="font-bold">{watch.colours[style - 1]}</span>
            <span className="text-dark-grey">
              {" "}
              · Colour {style} of {count}
            </span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <AddToCart watch={watch} colour={style} withQuantity className="w-full s:w-auto" />
            <Link href={localPath(ROUTES.collection)} className="btn btn-filled btn-light text-sm [--padding:1.25rem]">
              View all watches
            </Link>
          </div>
          {(prev || next) && (
            <nav aria-label="Other watches" className="mt-6 flex flex-wrap gap-2 border-t border-grey pt-6">
              {prev && (
                <Link
                  href={localPath(watchPath(prev.slug))}
                  aria-label={`Previous watch: ${prev.name}`}
                  className="btn btn-filled btn-light inline-flex items-center gap-2 text-sm [--padding:1.25rem] [&_svg]:size-3"
                >
                  <Icon type="movePrevious" className="rtl:-scale-x-100" />
                  Previous
                </Link>
              )}
              {next && (
                <Link
                  href={localPath(watchPath(next.slug))}
                  aria-label={`Next watch: ${next.name}`}
                  className="btn btn-filled btn-light inline-flex items-center gap-2 text-sm [--padding:1.25rem] [&_svg]:size-3"
                >
                  Next
                  <Icon type="moveNext" className="rtl:-scale-x-100" />
                </Link>
              )}
            </nav>
          )}
        </SlideUp>

        <div className="order-1 grid justify-items-center l:order-2">
          <div
            role="slider"
            tabIndex={0}
            aria-label="Drag to explore colours"
            aria-valuemin={1}
            aria-valuemax={count}
            aria-valuenow={style}
            aria-valuetext={watch.colours[style - 1]}
            className="relative aspect-square w-[min(100%,30rem)] cursor-grab touch-pan-y select-none active:cursor-grabbing"
            onPointerDown={(e) => {
              drag.current = e.clientX
              e.currentTarget.setPointerCapture(e.pointerId)
              setPlaying(false)
            }}
            onPointerMove={(e) => {
              if (drag.current === null) return
              const dx = e.clientX - drag.current
              if (Math.abs(dx) >= DRAG_STEP_PX) {
                step(dx < 0 ? 1 : -1)
                drag.current = e.clientX
              }
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault()
                setPlaying(false)
                step(e.key === "ArrowRight" ? 1 : -1)
              }
            }}
          >
            <AnimatePresence initial={false}>
              <motion.img
                key={style}
                src={watch.images[style - 1]}
                alt={`${watch.name}, ${watch.colours[style - 1]}`}
                draggable={false}
                className="product-photo absolute inset-0 size-full object-contain"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
              />
            </AnimatePresence>
          </div>
          <span aria-hidden className="mt-2 h-4 w-[min(70%,22rem)] rounded-[50%] bg-black/10 blur-md" />
          <p className="legend100 mt-3 text-dark-grey">Drag to explore</p>

          <ul aria-label="Colours" className="mt-6 flex flex-wrap justify-center gap-2">
            {watch.images.map((src, i) => (
              <li key={src}>
                <button
                  type="button"
                  aria-label={watch.colours[i]}
                  title={watch.colours[i]}
                  aria-pressed={style === i + 1}
                  onClick={() => {
                    setPlaying(false)
                    setStyle(i + 1)
                  }}
                  className={cn(
                    "block size-10 overflow-hidden rounded-full bg-white ring-offset-2 m:size-8 ring-offset-light-grey transition-shadow",
                    style === i + 1 ? "ring-2 ring-accent" : "ring-1 ring-grey hover:ring-mauve",
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" loading="lazy" className="size-full scale-[2.4] object-cover" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="order-3 justify-self-end">
          {count > 1 && !reducedMotion && (
            <button
              type="button"
              aria-label={playing ? "Pause" : "Play"}
              onClick={() => setPlaying((p) => !p)}
              className="grid size-10 place-items-center rounded-full bg-another-light-grey text-light-black hover:bg-rose-gold hover:text-ink transition-[background,color] duration-300 [&_svg]:size-3"
            >
              <Icon type={playing ? "pause" : "play"} />
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
