"use client"

import { useEffect, useRef, useState } from "react"
import { useInView } from "framer-motion"
import { Icon } from "@/components/icons/icon"
import { ProductLightbox } from "@/components/watches/product-lightbox"
import { cn } from "@/lib/utils"
import { useWatchStyle } from "./style-context"

/**
 * Media roller of the reference (RollerLoop), with the watch's own photos (one per colour): one large
 * centred card with its neighbours peeking in at the sides, Previous / Next arrows at the screen edges
 * that wrap around, and dash pagination. Clicking a photo opens it full screen; the colour viewed there
 * becomes the page's selected colour.
 */
export function StyleGallery({ name, images, colours }: { name: string; images: string[]; colours: string[] }) {
  const listRef = useRef<HTMLUListElement>(null)
  const shown = useInView(listRef, { once: true })
  const [index, setIndex] = useState(0)
  const [viewing, setViewing] = useState<number | null>(null)
  const { setStyle, setPlaying } = useWatchStyle()

  useEffect(() => {
    const list = listRef.current
    if (!list) return
    // The card closest to the middle of the list is the current one.
    const onScroll = () => {
      const middle = list.getBoundingClientRect().left + list.clientWidth / 2
      let best = 0
      let distance = Infinity
      Array.from(list.children).forEach((child, i) => {
        const rect = child.getBoundingClientRect()
        const d = Math.abs(rect.left + rect.width / 2 - middle)
        if (d < distance) {
          distance = d
          best = i
        }
      })
      setIndex(best)
    }
    list.addEventListener("scroll", onScroll, { passive: true })
    return () => list.removeEventListener("scroll", onScroll)
  }, [images.length])

  const go = (next: number) => {
    const target = listRef.current?.children[(next + images.length) % images.length] as HTMLElement | undefined
    target?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" })
  }

  const arrow = (dir: -1 | 1) => (
    <button
      type="button"
      aria-label={dir < 0 ? "Previous photo" : "Next photo"}
      onClick={() => go(index + dir)}
      className={cn(
        "btn-icon btn-translucent-dark pointer-events-auto absolute top-0 -translate-y-1/2",
        dir < 0 ? "start-[var(--outer-margin)]" : "end-[var(--outer-margin)]",
      )}
    >
      <Icon type={dir < 0 ? "movePrevious" : "moveNext"} className="rtl:-scale-x-100" />
    </button>
  )

  return (
    <section aria-label={`${name} in every colour`} className={cn("relative bg-white py-[clamp(3rem,6vw,5rem)]", shown && "roller-show")}>
      <div className="relative">
        <ul
          ref={listRef}
          className="flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain px-[8%] [scrollbar-width:none] m:px-[15%] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((src, i) => (
            <li
              key={src}
              style={{ "--index": i } as React.CSSProperties}
              className="roller-card w-full shrink-0 snap-center"
            >
              <button
                type="button"
                aria-label={`View ${name}, ${colours[i]}, full screen`}
                onClick={() => setViewing(i)}
                className="group relative block aspect-[4/5] w-full cursor-zoom-in overflow-hidden bg-surface m:aspect-[16/9]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`${name}, ${colours[i]}`}
                  loading="lazy"
                  decoding="async"
                  className="product-photo size-full object-contain p-[6%] transition-transform duration-700 group-hover:scale-[1.03]"
                />
                <span className="legend100 absolute start-4 bottom-4 text-start text-dark-grey">{colours[i]}</span>
                <span className="absolute end-5 bottom-5 grid size-8 place-items-center rounded-full bg-grey/30 text-light-black backdrop-blur-[5px] transition-colors duration-300 group-hover:bg-[rgb(243_243_243/0.5)] [&_svg]:size-3">
                  <Icon type="plus" />
                </span>
              </button>
            </li>
          ))}
        </ul>

        {images.length > 1 && (
          <div className="pointer-events-none absolute inset-x-0 top-1/2 h-0">
            {arrow(-1)}
            {arrow(1)}
          </div>
        )}
      </div>

      <ul aria-label="Gallery pagination" className="mt-6 flex flex-wrap justify-center gap-1.5 px-[var(--outer-margin)]">
        {images.map((src, i) => (
          <li key={src}>
            <button type="button" aria-label={`Show ${colours[i]}`} aria-current={index === i} onClick={() => go(i)} className="flex h-8 items-center m:h-4">
              <span className={cn("block h-[3px] rounded-full transition-[width,background] duration-300", index === i ? "w-[3.75rem] bg-light-black" : "w-[2.25rem] bg-grey")} />
            </button>
          </li>
        ))}
      </ul>

      <ProductLightbox
        name={name}
        images={images}
        index={viewing}
        onIndexChange={setViewing}
        onClose={() => {
          if (viewing !== null) {
            setPlaying(false)
            setStyle(viewing + 1)
          }
          setViewing(null)
        }}
      />
    </section>
  )
}
