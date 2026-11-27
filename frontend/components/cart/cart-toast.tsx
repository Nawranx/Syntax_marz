"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import { Check, X } from "lucide-react"
import { useCatalog } from "@/components/providers/catalog"
import { ADDED_EVENT } from "@/lib/cart"
import { findWatch } from "@/lib/catalog-shared"
import { formatPrice } from "@/lib/money"
import { localPath, ROUTES } from "@/lib/site"

type Added = { slug: string; colour: number; quantity: number; at: number }

/** "Added to your cart" confirmation, shown for a few seconds after Add to Cart (top right, under the bar). */
export function CartToast() {
  const catalog = useCatalog()
  const [added, setAdded] = useState<Added | null>(null)

  useEffect(() => {
    const onAdded = (e: Event) => setAdded({ ...(e as CustomEvent<Omit<Added, "at">>).detail, at: Date.now() })
    window.addEventListener(ADDED_EVENT, onAdded)
    return () => window.removeEventListener(ADDED_EVENT, onAdded)
  }, [])

  useEffect(() => {
    if (!added) return
    const timer = window.setTimeout(() => setAdded(null), 4000)
    return () => window.clearTimeout(timer)
  }, [added])

  const watch = added ? findWatch(catalog, added.slug) : undefined
  const colour = added && watch ? Math.min(added.colour, watch.images.length) : 1

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 top-[calc(var(--nav-main-bar-height)+0.75rem)] z-[9996] flex justify-end m:inset-x-auto m:end-6">
      <AnimatePresence>
        {added && watch && (
          <motion.div
            key={added.at}
            role="status"
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            className="pointer-events-auto flex w-full max-w-sm gap-3 rounded-2xl bg-white p-3 shadow-[0_24px_60px_-20px_rgb(26_10_14/0.55)] ring-1 ring-grey/40"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={watch.images[colour - 1] ?? watch.image} alt="" className="product-photo size-16 shrink-0 rounded-xl bg-surface object-contain p-1" />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-xs font-bold tracking-[0.08em] text-bordeaux uppercase [&_svg]:size-3.5">
                <Check strokeWidth={2.5} />
                Added to your cart
              </p>
              <p className="truncate font-[family-name:var(--font-display)] text-lg leading-snug">{watch.name}</p>
              <p className="truncate text-xs text-dark-grey">
                {watch.colours[colour - 1]} · Qty {added.quantity}
                {watch.price ? ` · ${formatPrice(watch.price * added.quantity)}` : ""}
              </p>
              <div className="mt-2 flex gap-2">
                <Link href={localPath(ROUTES.cart)} onClick={() => setAdded(null)} className="btn btn-filled btn-dark text-[0.6875rem] [--btn-height:2.1rem] [--padding:1rem]">
                  View cart
                </Link>
                <button type="button" onClick={() => setAdded(null)} className="btn btn-filled btn-light text-[0.6875rem] [--btn-height:2.1rem] [--padding:1rem]">
                  Keep shopping
                </button>
              </div>
            </div>
            <button type="button" aria-label="Close" onClick={() => setAdded(null)} className="grid size-7 shrink-0 place-items-center rounded-full text-dark-grey hover:bg-surface [&_svg]:size-4">
              <X strokeWidth={1.75} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
