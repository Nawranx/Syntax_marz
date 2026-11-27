"use client"

import Link from "next/link"
import { Icon } from "@/components/icons/icon"
import { SlideUp } from "@/components/motion/slide-up"
import { SpotlightCard } from "@/components/motion/spotlight-card"
import { localPath, resolveHref } from "@/lib/site"
import { cn } from "@/lib/utils"

export type PushBottomWatch = { src: string; alt: string; name: string; kicker: string; href: string }

type Props = {
  className?: string
  kicker?: string
  title: string
  link: { label: string; href: string; ariaLabel?: string }
  /** Watches shown as cards under the heading, each linking to its page. */
  images: PushBottomWatch[]
}

/**
 * Banner closing the homepage: heading and one button, then a row of watch cards (photo, line, name)
 * that light up and lift under the pointer. Four cards on phones, five from 1025px.
 */
export function PushBottom({ className, kicker, title, link, images }: Props) {
  const target = resolveHref(link.href)

  return (
    <section className={cn("full-grid bg-surface py-[clamp(3.5rem,8vw,6rem)]", className)}>
      <SlideUp className="col-[main] mb-[clamp(2rem,5vw,3.5rem)] flex flex-col items-center gap-5 text-center text-light-black">
        <hgroup className="flex flex-col">
          {kicker && <p className="surtitle70 text-pretty text-kicker uppercase">{kicker}</p>}
          <h2 className="headline100">{title}</h2>
        </hgroup>
        <Link href={target.href} aria-label={link.ariaLabel} className="btn btn-filled btn-dark inline-flex items-center text-sm">
          {link.label}
        </Link>
      </SlideUp>

      <ul className="col-[main] grid grid-cols-2 gap-3 m:grid-cols-4 m:gap-4 l:grid-cols-5">
        {images.map((watch, index) => (
          <li key={watch.src} className={cn(index > 3 && "max-l:hidden")}>
            <SpotlightCard className="h-full">
              <Link
                href={localPath(watch.href)}
                className="flex h-full flex-col overflow-hidden rounded-xl bg-white ring-1 ring-grey/40"
              >
                <span className="block aspect-square overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={watch.src}
                    alt={watch.alt}
                    loading="lazy"
                    decoding="async"
                    className="product-photo size-full object-contain p-[10%] transition-transform duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] [@media(hover:hover)]:group-hover/card:scale-[1.07]"
                  />
                </span>
                <span className="flex flex-1 flex-col gap-1 border-t border-grey/30 px-4 pt-3 pb-4">
                  <span className="surtitle50 text-kicker">{watch.kicker}</span>
                  <span className="headline30 leading-tight">{watch.name}</span>
                  <span className="legend90 mt-auto inline-flex items-center gap-1.5 pt-2 font-bold text-accent [&_svg]:size-3 [&_svg]:transition-transform [&_svg]:duration-300 [@media(hover:hover)]:group-hover/card:[&_svg]:translate-x-1">
                    Discover
                    <Icon type="chevron" className="rtl:-scale-x-100" />
                  </span>
                </span>
              </Link>
            </SpotlightCard>
          </li>
        ))}
      </ul>
    </section>
  )
}
