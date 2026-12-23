"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { motion, useMotionValueEvent, useScroll, useTransform, type Variants } from "framer-motion"
import Link from "next/link"
import { Icon } from "@/components/icons/icon"
import { resolveHref } from "@/lib/site"
import { cn, ramp } from "@/lib/utils"
import { usePreferences } from "@/components/providers/preferences"

/**
 * Scroll thresholds in viewport heights, measured from the top of the 200vh hero
 * (so progress = vh / 200): text and overlay fade between 5vh and 45vh,
 * the cards come in at 45vh and go back at 35vh.
 */
const HERO_VH = 200
const at = (vh: number) => vh / HERO_VH
const PHASE = { fadeStart: at(5), fadeEnd: at(45), enter: at(45), reset: at(35) } as const

const textParent: Variants = {
  pre: { opacity: 0, y: 36 },
  show: { opacity: 1, y: 0, transition: { ease: "easeOut", duration: 0.6, when: "beforeChildren", staggerChildren: 0.18 } },
}
const textChild: Variants = {
  pre: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { ease: "easeOut", duration: 0.45 } },
}

export type HeroRollerItem = {
  id: string
  href: string
  kicker: string
  title: string
  image: string
  imageAlt: string
}

export type HeroMediaOverlayProps = {
  className?: string
  kicker?: string
  title: string
  ctaLabel?: string
  ctaHref?: string
  /** Product photo on a white background. */
  image: string
  imageAlt?: string
  /** Hero video from the admin: plays full screen (muted, looping) in place of the photo. */
  video?: { src: string; type: string }
  items: HeroRollerItem[]
}

type Installation = "is-pristine" | "show" | "is-hidden"

/**
 * Homepage hero.
 * Sticky product photo → text fades and a dark overlay comes in → the featured cards rise into place.
 */
export function HeroMediaOverlay({
  className,
  kicker,
  title,
  ctaLabel = "Discover more",
  ctaHref = "#",
  image,
  imageAlt = "",
  video,
  items,
}: HeroMediaOverlayProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const { reducedMotion } = usePreferences()
  const [transitionDone, setTransitionDone] = useState(false)
  const [focusWithin, setFocusWithin] = useState(false)
  const [installation, setInstallation] = useState<Installation>("is-pristine")
  const { scrollYProgress: progress } = useScroll({ target: rootRef, offset: ["start start", "end start"] })

  const overlayOpacity = useTransform(progress, ramp(PHASE.fadeStart, PHASE.fadeEnd, 0, 1))
  const textOpacity = useTransform(progress, ramp(PHASE.fadeStart, PHASE.fadeEnd, 1, 0))

  const doneRef = useRef(false)
  const focusRef = useRef(false)
  const frameRef = useRef(0)

  /** Cards enter by jumping below the fold (no transition), then rising on the next frame. */
  const update = useCallback((done: boolean, focus: boolean) => {
    const wasVisible = doneRef.current || focusRef.current
    doneRef.current = done
    focusRef.current = focus
    setTransitionDone(done)
    setFocusWithin(focus)
    const visible = done || focus
    if (visible === wasVisible) return
    cancelAnimationFrame(frameRef.current)
    if (visible) {
      setInstallation("is-pristine")
      frameRef.current = requestAnimationFrame(() => {
        listRef.current?.scrollTo({ left: 0 })
        setInstallation("show")
      })
    } else {
      setInstallation((state) => (state === "show" ? "is-hidden" : "is-pristine"))
    }
  }, [])

  useEffect(() => () => cancelAnimationFrame(frameRef.current), [])

  useMotionValueEvent(progress, "change", (p) => {
    const done = doneRef.current
    update(!done && p >= PHASE.enter ? true : done && p <= PHASE.reset ? false : done, focusRef.current)
  })

  const installationVisible = transitionDone || focusWithin

  const cta = resolveHref(ctaHref)

  const onMediaClick = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("a, button")) return
    document.querySelector<HTMLAnchorElement>("[data-hero-cta]")?.click()
  }, [])

  return (
    <div
      ref={rootRef}
      id="hero"
      className={cn(
        "hero-media-overlay relative full-grid -mt-[calc(var(--nav-main-bar-height)-1px)] bg-surface",
        reducedMotion ? "h-[100svh]" : "h-[calc(var(--svh)*200)]",
        className,
      )}
    >
      {/* Media: sticky product photo, with the dark overlay that fades in as you scroll. */}
      <div
        className="sticky top-0 col-[doc] row-start-1 h-[calc(var(--svh)*100+2px)] w-full overflow-hidden pt-[var(--nav-main-bar-height)]"
        onClick={onMediaClick}
      >
        {video ? (
          <video
            aria-label={imageAlt}
            className="absolute inset-0 size-full object-cover"
            poster={image}
            autoPlay={!reducedMotion}
            muted
            loop
            playsInline
            preload="metadata"
          >
            <source src={video.src} type={video.type} />
          </video>
        ) : (
          /* Photo area stops above the text block so the watch is never covered by the heading. */
          <div className="mx-auto h-[calc(100%-14rem)] w-full max-w-[max(1100px,76.39rem)] bg-surface m:h-[calc(100%-17rem)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image}
              alt={imageAlt}
              fetchPriority="high"
              className="product-photo size-full object-contain p-[clamp(0.5rem,3vw,2rem)]"
            />
          </div>
        )}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[1] bg-white/85 backdrop-blur-[5px]"
          style={{ opacity: reducedMotion ? (installationVisible ? 1 : 0) : focusWithin ? 1 : overlayOpacity }}
        />
      </div>

      {/* Text block: rises in on load, fades out on scroll. */}
      <motion.div
        className="pointer-events-none absolute inset-x-0 top-0 z-[2] full-grid h-[calc(var(--svh)*100)] content-end"
        style={{ opacity: reducedMotion ? (installationVisible ? 0 : 1) : focusWithin ? 0 : textOpacity }}
        data-isinteractive={!installationVisible}
      >
        <motion.div
          className="col-[main] row-start-1 flex flex-col items-center gap-5 pb-20 text-center text-light-black m:col-[col_3/span_8]"
          variants={textParent}
          initial={reducedMotion ? false : "pre"}
          animate="show"
        >
          <motion.hgroup variants={textChild} className="grid gap-2 px-2 m:gap-2.5">
            {kicker && <p className="surtitle70 tracking-[0.06em] text-kicker uppercase">{kicker}</p>}
            <h1 className="headline100 text-balance">{title}</h1>
          </motion.hgroup>
          {ctaLabel && (
            <motion.div variants={textChild} className={cn(installationVisible ? "pointer-events-none" : "pointer-events-auto")}>
              <Link
                data-hero-cta
                href={cta.href}
                className="btn btn-filled btn-dark inline-flex items-center text-sm"
                aria-label={`${ctaLabel} - ${title}`}
                tabIndex={installationVisible ? -1 : undefined}
              >
                {ctaLabel}
              </Link>
            </motion.div>
          )}
        </motion.div>
      </motion.div>

      {/* Featured cards: rise into place once the overlay is in. */}
      <div
        className="sticky top-0 z-[3] col-[doc] row-start-1 grid h-[calc(var(--svh)*100)] content-center overflow-hidden"
        style={{ pointerEvents: installationVisible ? "auto" : "none" }}
        onFocusCapture={() => update(doneRef.current, true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) update(doneRef.current, false)
        }}
      >
        <nav aria-label="Featured watches" className={cn("hero-roller mx-auto w-full max-w-[max(1920px,133.33rem)]", installation)}>
          <ul
            ref={listRef}
            tabIndex={-1}
            className="flex snap-x snap-mandatory scroll-px-[var(--outer-margin)] gap-[var(--grid-gap)] overflow-x-auto px-[var(--outer-margin)] pt-2.5 pb-5 [scrollbar-width:none] m:grid m:grid-cols-3 m:overflow-visible"
          >
            {items.map((item, index) => {
              const link = resolveHref(item.href)
              return (
                <li
                  key={item.id}
                  style={{ "--index": index } as React.CSSProperties}
                  className="hero-roller-card w-[83%] shrink-0 snap-center first:snap-start m:w-auto"
                >
                  <Link
                    href={link.href}
                    tabIndex={installationVisible ? undefined : -1}
                    className="group block overflow-hidden rounded-[0.625rem] bg-surface focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                  >
                    <figure className="@container grid aspect-[4/5] items-end *:[grid-area:1/1]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.image}
                        alt=""
                        loading="lazy"
                        className="product-photo size-full object-contain px-6 pt-6 pb-[7.5rem] transition-transform duration-700 ease-[ease] group-hover:scale-105"
                      />
                      <figcaption className="relative z-[2] mx-5 mb-[3.75rem] flex flex-col items-center text-center text-balance text-light-black">
                        <span className="text-[clamp(0.6875rem,0.25rem+1.8519cqw,0.875rem)] leading-[1.43] tracking-[0.125em] text-kicker uppercase">
                          {item.kicker}
                        </span>
                        <h3 className="text-[clamp(1.375rem,-0.375rem+10.3704cqw,3.125rem)] leading-none font-[family-name:var(--font-display)] font-medium">{item.title}</h3>
                      </figcaption>
                    </figure>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>

      {/* Scroll invitation: animated arrow that fades out as soon as you scroll. */}
      {!reducedMotion && <ScrollInvit />}
    </div>
  )
}

function ScrollInvit() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] })
  const opacity = useTransform(scrollYProgress, ramp(0.05, 0.1, 1, 0))
  const playState = useTransform(opacity, (o) => (o === 0 ? "paused" : "running"))
  return (
    <motion.div
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute top-0 z-20 flex h-[calc(var(--svh)*100)] w-full items-end justify-center"
      style={{ opacity }}
    >
      <motion.div className="scroll-invit sticky bottom-[5vh] text-light-black" style={{ animationPlayState: playState }}>
        <Icon type="arrowUp" className="rotate-180" />
      </motion.div>
    </motion.div>
  )
}
