"use client"

import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion, useScroll, useSpring, useTransform } from "framer-motion"
import { usePreferences } from "@/components/providers/preferences"

/** Photo film (no video): seconds each colour stays on screen. */
const FRAME_SECONDS = 4.5

export type RevealVideo = {
  src: string
  type: string
  /** Playback speed: below 1 for slow motion (real footage); 1 for films already made slow. */
  rate: number
}

type Props = {
  /** Product video: autoplays muted and looping. Without it the photos play as a slow film. */
  video?: RevealVideo
  /** The watch's photos: the first one is the video poster. */
  images: string[]
  alt: string
  leftText: string
  rightText: string
}

/**
 * Scroll zoom reveal (ref: Framer "Scroll Zoom Reveal"): pinned for three screens of scroll, the media
 * opens from a 15vw × 5vh pill between two words to the full screen, its corners squaring on a spring.
 * The picture inside stays screen-sized and centred, so the growing frame works as a mask. Scrolling
 * back up closes it again. The media autoplays muted, in slow motion; with reduced motion it is shown
 * full size and still.
 */
export function ScrollZoomReveal({ video, images, alt, leftText, rightText }: Props) {
  const ref = useRef<HTMLElement>(null)
  const { reducedMotion } = usePreferences()
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] })
  const width = useTransform(scrollYProgress, [0, 1], ["15vw", "100vw"])
  // Small-viewport height units, so the frame does not jump while the iOS address bar shows and hides.
  const height = useTransform(scrollYProgress, [0, 1], [5, 100], { clamp: true })
  const heightCss = useTransform(height, (h) => `calc(var(--svh) * ${h})`)
  const borderRadius = useSpring(useTransform(scrollYProgress, [0, 1], [50, 0]), { stiffness: 90, damping: 25, mass: 0.6 })
  // The words beside the video fade out as it grows and pushes them off the screen, so no half-cut word stays.
  const sideOpacity = useTransform(scrollYProgress, [0.15, 0.4], [1, 0])

  if (reducedMotion) {
    return (
      <section aria-label={alt} className="relative h-[calc(var(--svh)*100)] overflow-hidden bg-white">
        <Media video={video} images={images} alt={alt} still />
      </section>
    )
  }

  return (
    <section ref={ref} aria-label={alt} className="relative h-[calc(var(--svh)*250)] bg-white m:h-[400vh]">
      <div className="sticky top-0 flex h-[calc(var(--svh)*100)] items-center justify-center gap-2.5 overflow-hidden px-5 m:gap-4 xxl:gap-5">
        <motion.span style={{ opacity: sideOpacity }} className="w-[100px] shrink-0 text-end font-[family-name:var(--font-display)] text-[22px] font-medium whitespace-nowrap text-light-black m:w-[160px] m:text-[40px] xxl:w-[max(250px,17.36rem)] xxl:text-[max(55px,3.82rem)]">
          {leftText}
        </motion.span>
        <motion.div style={{ width, height: heightCss, borderRadius }} className="relative shrink-0 overflow-hidden bg-surface">
          <div className="absolute top-1/2 left-1/2 h-[calc(var(--svh)*100)] w-[100vw] -translate-x-1/2 -translate-y-1/2">
            <Media video={video} images={images} alt={alt} />
          </div>
        </motion.div>
        <motion.span style={{ opacity: sideOpacity }} className="w-[100px] shrink-0 text-start font-[family-name:var(--font-display)] text-[22px] font-medium whitespace-nowrap text-light-black m:w-[160px] m:text-[40px] xxl:w-[max(250px,17.36rem)] xxl:text-[max(55px,3.82rem)]">
          {rightText}
        </motion.span>
      </div>
    </section>
  )
}

/** The product video, or a slow film of the photos when there is none. */
function Media({ video, images, alt, still }: { video?: RevealVideo; images: string[]; alt: string; still?: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const rate = video?.rate ?? 1

  useEffect(() => {
    const node = videoRef.current
    if (!node) return
    const slow = () => {
      node.playbackRate = rate
    }
    // Keep the film going round and round: restart it if it ends or the browser pauses it
    // (off-screen power saving, returning to the tab). Still mode never plays.
    const resume = () => {
      if (!still && node.paused) node.play().catch(() => {})
    }
    const onEnded = () => {
      node.currentTime = 0
      resume()
    }
    const onVisible = () => document.visibilityState === "visible" && resume()
    slow()
    node.addEventListener("play", slow)
    node.addEventListener("pause", resume)
    node.addEventListener("ended", onEnded)
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      node.removeEventListener("play", slow)
      node.removeEventListener("pause", resume)
      node.removeEventListener("ended", onEnded)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [rate, still])

  if (video) {
    return (
      <video
        ref={videoRef}
        aria-label={alt}
        className="size-full object-cover"
        poster={images[0]}
        autoPlay={!still}
        muted
        loop
        playsInline
        preload="metadata"
      >
        <source src={video.src} type={video.type} />
      </video>
    )
  }
  return <PhotoFilm images={images} alt={alt} still={still} />
}

/** Each colour of the watch in turn, slowly zooming into the dial and cross-fading to the next. */
function PhotoFilm({ images, alt, still }: { images: string[]; alt: string; still?: boolean }) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (still || images.length < 2) return
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % images.length), FRAME_SECONDS * 1000)
    return () => window.clearInterval(timer)
  }, [still, images.length])

  return (
    <div role="img" aria-label={alt} className="relative size-full bg-surface">
      <AnimatePresence initial={false}>
        <motion.img
          key={images[index]}
          src={images[index]}
          alt=""
          decoding="async"
          className="product-photo absolute inset-0 size-full object-cover"
          initial={{ opacity: 0, scale: 1.18 }}
          animate={{ opacity: 1, scale: still ? 1.18 : 1.42 }}
          exit={{ opacity: 0 }}
          transition={{
            opacity: { duration: 1.6, ease: "easeInOut" },
            scale: { duration: FRAME_SECONDS + 1.6, ease: "linear" },
          }}
        />
      </AnimatePresence>
    </div>
  )
}
