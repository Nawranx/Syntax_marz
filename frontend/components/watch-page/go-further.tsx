"use client"

import { useRef } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { Icon } from "@/components/icons/icon"
import { SlideUp } from "@/components/motion/slide-up"
import { SpotlightCard } from "@/components/motion/spotlight-card"
import { useParallax } from "@/components/motion/use-parallax"
import { usePreferences } from "@/components/providers/preferences"
import { cn } from "@/lib/utils"

export type FurtherCard = { title: string; text: string; href: string; image?: string; dark?: boolean }

/**
 * One card: the watch on top, drifting with the scroll and zooming in a little on hover; below it the name
 * (up to two lines), two lines of text and "Discover more", with fixed heights so every card in a row lines up.
 */
function Card({ card }: { card: FurtherCard }) {
  const ref = useRef<HTMLAnchorElement>(null)
  const { reducedMotion } = usePreferences()
  const y = useParallax(ref)

  return (
    <SpotlightCard className="h-full overflow-hidden">
      <Link
        ref={ref}
        href={card.href}
        className={cn(
          "flex h-full flex-col overflow-hidden rounded-xl",
          card.dark ? "bg-white text-light-black ring-1 ring-grey/40" : "bg-surface text-light-black",
        )}
      >
        {card.image && (
          <div className="relative aspect-square overflow-hidden">
            <div className="size-full transition-transform duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] [@media(hover:hover)]:group-hover/card:scale-[1.06]">
              <motion.img
                src={card.image}
                alt=""
                loading="lazy"
                decoding="async"
                className="product-photo size-full object-contain p-[8%]"
                style={reducedMotion ? undefined : { y, scale: 1.1 }}
              />
            </div>
          </div>
        )}
        <SlideUp className="flex flex-1 flex-col p-[clamp(1.25rem,2vw,1.75rem)] pt-0">
          <span className="headline30 mb-2 line-clamp-2 min-h-[2.62em]">{card.title}</span>
          <span className={cn("legend100 mb-5 line-clamp-2 min-h-[2.75em]", card.dark ? "text-on-accent/80" : "text-dark-grey")}>
            {card.text}
          </span>
          <span className="legend100 mt-auto inline-flex items-center gap-2 font-bold text-accent [&_svg]:size-3.5 [&_svg]:transition-transform [&_svg]:duration-300 [@media(hover:hover)]:group-hover/card:[&_svg]:translate-x-1 [.dark-theme_&]:text-on-accent">
            Discover more
            <Icon type="chevron" className="rtl:-scale-x-100" />
          </span>
        </SlideUp>
      </Link>
    </SpotlightCard>
  )
}

/** "Go further" / similar watches: an even grid of equal cards (one column, two from 480px, four from 1025px). */
export function GoFurther({ heading = "Go further", cards }: { heading?: string; cards: FurtherCard[] }) {
  return (
    <section className="full-grid bg-white py-[clamp(3.5rem,8vw,7rem)]">
      <SlideUp className="col-[main] mb-[clamp(2rem,5vw,3.5rem)] text-center text-light-black">
        <h2 className="headline70">{heading}</h2>
      </SlideUp>
      <ul className="col-[main] grid gap-4 s:grid-cols-2 l:grid-cols-4 l:gap-5">
        {cards.map((card) => (
          <li key={card.title}>
            <Card card={card} />
          </li>
        ))}
      </ul>
    </section>
  )
}
