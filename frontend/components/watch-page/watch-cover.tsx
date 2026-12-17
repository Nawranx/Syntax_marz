"use client"

import { useState } from "react"
import { motion, transform, useMotionValueEvent, useScroll, useTransform } from "framer-motion"
import { useNav } from "@/components/navigation/nav-context"
import { usePreferences } from "@/components/providers/preferences"
import { AddToCart } from "@/components/cart/add-to-cart"
import { cn } from "@/lib/utils"
import type { Watch } from "@/lib/watches"
import { useWatchStyle } from "./style-context"

/**
 * "Order Now" button pinned under the top bar, sliding up and fading out with it (ref: nav-v2/Configure.js).
 * It adds the colour currently picked on the page to the cart.
 */
function PinnedOrder({ watch }: { watch: Watch }) {
  const nav = useNav()
  const { style } = useWatchStyle()
  // Phones: the pill would sit on the title and the main photo, so it waits until the cover has scrolled away.
  const { scrollY } = useScroll()
  const [pastCover, setPastCover] = useState(false)
  useMotionValueEvent(scrollY, "change", (y) => setPastCover(y > window.innerHeight * 0.9))
  return (
    <div
      inert={!nav.pinned}
      className={cn(
        "fixed end-[var(--outer-margin)] z-[9990] transition-[top,opacity] duration-300 ease-[cubic-bezier(0.25,0.1,0.35,1)]",
        !pastCover && "max-m:pointer-events-none max-m:invisible max-m:opacity-0",
        nav.pinned
          ? "top-[calc(var(--nav-main-bar-height)+1.38rem)] opacity-100"
          : "top-[calc(var(--nav-main-bar-height)+1.38rem-5rem)] opacity-0",
      )}
    >
      <AddToCart watch={watch} colour={style} className="[&_.btn]:[--btn-height:2.25rem] [&_.btn]:[--padding:1rem] [&_svg]:size-3.5" />
    </div>
  )
}

/** Viewport height, read when a scroll value is computed (0 during server rendering). */
const vh = () => (typeof window === "undefined" ? 0 : window.innerHeight)

/**
 * Watch page cover (ref: cover/intro/CoverIntroImage.js, PageTitleBlock.js, Skyline.js): the name rises
 * in on load, sticks under the top bar and fades out over the first 10% of a screen of scroll; the watch
 * scrolls with the page; the two-column introduction fades in between 40% and 60% of a screen of scroll.
 */
export function WatchCover({ watch }: { watch: Watch }) {
  const { reducedMotion } = usePreferences()
  const { scrollY } = useScroll()
  // Without a viewport (server rendering), start as the page does at the top: title shown, intro hidden.
  const titleOpacity = useTransform(scrollY, (y) => (vh() ? transform(y, [0, vh() * 0.1], [1, 0]) : 1))
  const titleVisibility = useTransform(titleOpacity, (o) => (o === 0 ? "hidden" : "visible"))
  const introOpacity = useTransform(scrollY, (y) => (vh() ? transform(y, [vh() * 0.4, vh() * 0.6], [0, 1]) : 0))

  return (
    <>
      <PinnedOrder watch={watch} />
      <header className="relative full-grid overflow-x-clip bg-white pb-[10vh] m:pb-[20vh]">
        <motion.hgroup
          className={cn(
            "sticky top-[var(--top-ofs)] z-[1] col-[main] row-start-1 grid h-fit pt-[var(--top-ofs)] text-center text-light-black",
            "[--top-ofs:max(5vh,4.25rem)] m:col-[col_2/span_10] m:[--top-ofs:10vh] l:col-[col_3/span_8]",
            "[&>*]:[text-shadow:0_0_12px_rgba(0,0,0,0.05)]",
          )}
          style={reducedMotion ? undefined : { opacity: titleOpacity, visibility: titleVisibility }}
        >
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "tween", duration: 0.6 }}
          >
            <p className="surtitle100 text-kicker uppercase">{watch.kicker}</p>
            <h1 className="headline100 text-balance">{watch.name}</h1>
          </motion.div>
        </motion.hgroup>

        <figure className="col-[doc] row-start-2 mt-[6vh] flex w-full justify-center">
          <div className="-mb-[5vh] flex w-full items-end justify-center m:items-start">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={watch.image}
              alt={watch.name}
              fetchPriority="high"
              className="product-photo aspect-square w-[min(100%,62vh,75rem)] object-contain m:w-[min(70%,62vh,75rem)]"
            />
          </div>
        </figure>

        <motion.div
          style={reducedMotion ? undefined : { opacity: introOpacity }}
          className="relative col-[main] row-start-3 grid grid-cols-[repeat(var(--grid-col-num),minmax(0,1fr))] gap-x-[var(--grid-gap)] pt-[10vh] text-light-black"
        >
          <h2 className="headline70 col-[1/span_6] mb-6 text-balance m:col-[1/span_10] m:mb-10 l:col-[1/span_5] l:mb-0">
            {watch.story.headline}
          </h2>
          <div className="body50 col-[1/span_6] m:col-[4/span_9] l:col-[7/span_6] l:row-start-1 [&>p]:mb-[30px]">
            <p className="headline30 text-balance">{watch.story.intro}</p>
            <p className="font-light">{watch.story.story}</p>
          </div>
        </motion.div>
      </header>
    </>
  )
}
