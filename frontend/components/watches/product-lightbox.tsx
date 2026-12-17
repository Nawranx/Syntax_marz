"use client"

import { useRef, useState } from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { AnimatePresence, motion } from "framer-motion"
import { Icon } from "@/components/icons/icon"
import { cn } from "@/lib/utils"

type Props = {
  name: string
  images: string[]
  /** Photo shown, or null when closed. */
  index: number | null
  onIndexChange: (index: number) => void
  onClose: () => void
}

const SWIPE_PX = 60

/**
 * Full-screen photo viewer: slides between photos (buttons, arrow keys, swipe), and tapping the
 * photo zooms in 2× around that point; moving the pointer then pans the zoomed photo.
 */
export function ProductLightbox({ name, images, index, onIndexChange, onClose }: Props) {
  const [direction, setDirection] = useState(1)
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const count = images.length
  const open = index !== null
  const current = index ?? 0

  const go = (delta: number) => {
    setZoom(null)
    setDirection(delta)
    onIndexChange((current + delta + count) % count)
  }

  const origin = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    return { x: ((e.clientX - rect.left) / rect.width) * 100, y: ((e.clientY - rect.top) / rect.height) * 100 }
  }

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setZoom(null)
          onClose()
        }
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-[10000] bg-surface transition-opacity duration-300 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <DialogPrimitive.Popup
          className="fixed inset-0 z-[10001] flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] outline-none transition-opacity duration-300 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0"
          onKeyDown={(e) => {
            if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return
            e.preventDefault()
            const rtl = getComputedStyle(e.currentTarget).direction === "rtl"
            go((e.key === "ArrowRight") !== rtl ? 1 : -1)
          }}
        >
          <div className="flex items-center justify-between gap-4 px-[var(--outer-margin)] py-4">
            <DialogPrimitive.Title className="legend100 font-bold text-light-black">
              {name} <span className="font-normal text-dark-grey">· {current + 1} / {count}</span>
            </DialogPrimitive.Title>
            <DialogPrimitive.Close aria-label="Close" className="btn-icon [&_svg]:size-4">
              <Icon type="close" />
            </DialogPrimitive.Close>
          </div>

          <div className="relative min-h-0 flex-1 overflow-hidden">
            <AnimatePresence initial={false} custom={direction} mode="popLayout">
              <motion.div
                key={current}
                custom={direction}
                variants={{
                  enter: (dir: number) => ({ x: `${dir * 40}%`, opacity: 0 }),
                  center: { x: "0%", opacity: 1 },
                  exit: (dir: number) => ({ x: `${dir * -40}%`, opacity: 0 }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ x: { type: "spring", stiffness: 260, damping: 32 }, opacity: { duration: 0.25 } }}
                className="absolute inset-0 bg-surface px-[calc(var(--outer-margin)+var(--btn-height))]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={images[current]}
                  alt={`${name}, photo ${current + 1} of ${count}`}
                  draggable={false}
                  onPointerDown={(e) => (start.current = { x: e.clientX, y: e.clientY })}
                  onPointerMove={(e) => zoom && setZoom(origin(e))}
                  onPointerUp={(e) => {
                    const from = start.current
                    start.current = null
                    if (!from) return
                    const dx = e.clientX - from.x
                    if (!zoom && count > 1 && Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(e.clientY - from.y)) {
                      const rtl = getComputedStyle(e.currentTarget).direction === "rtl"
                      go((dx < 0) !== rtl ? 1 : -1)
                    } else if (Math.abs(dx) < 8) {
                      setZoom(zoom ? null : origin(e))
                    }
                  }}
                  style={zoom ? { transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
                  className={cn(
                    "product-photo size-full touch-none object-contain select-none transition-transform duration-300 ease-out",
                    zoom ? "scale-[2] cursor-zoom-out" : "cursor-zoom-in",
                  )}
                />
              </motion.div>
            </AnimatePresence>

            {count > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous photo"
                  onClick={() => go(-1)}
                  className="btn-icon btn-translucent-dark absolute start-[var(--outer-margin)] top-1/2 z-[1] -translate-y-1/2"
                >
                  <Icon type="movePrevious" className="rtl:-scale-x-100" />
                </button>
                <button
                  type="button"
                  aria-label="Next photo"
                  onClick={() => go(1)}
                  className="btn-icon btn-translucent-dark absolute end-[var(--outer-margin)] top-1/2 z-[1] -translate-y-1/2"
                >
                  <Icon type="moveNext" className="rtl:-scale-x-100" />
                </button>
              </>
            )}
          </div>

          <div className="grid justify-items-center gap-3 px-[var(--outer-margin)] pt-3 pb-6">
            {count > 1 && (
              <ul aria-label="Thumbnails" className="flex gap-3 max-m:max-w-full max-m:gap-2 max-m:overflow-x-auto max-m:p-1 max-m:[scrollbar-width:none]">
                {images.map((src, i) => (
                  <li key={src}>
                    <button
                      type="button"
                      aria-label={`Show photo ${i + 1}`}
                      aria-current={current === i}
                      onClick={() => i !== current && go(i - current)}
                      className={cn(
                        "block size-14 overflow-hidden rounded-lg bg-white ring-offset-2 ring-offset-surface transition-shadow m:size-16",
                        current === i ? "ring-2 ring-accent" : "ring-1 ring-grey hover:ring-mauve",
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt="" className="product-photo size-full object-contain p-1" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="legend100 text-dark-grey">{zoom ? "Tap to zoom out" : "Tap the photo to zoom in"}</p>
          </div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
