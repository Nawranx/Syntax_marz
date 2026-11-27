"use client"

import { useRef, type ReactNode } from "react"
import { motion } from "framer-motion"
import { usePreferences } from "@/components/providers/preferences"
import { cn } from "@/lib/utils"

/**
 * Hover highlight for cards: a soft Rose Gold light follows the pointer inside the card, the card lifts a
 * little on a spring and gains a deeper shadow. Children can react with `group-hover/card:` classes.
 * With reduced motion the card does not move; the light still shows where the pointer is.
 */
export function SpotlightCard({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const { reducedMotion } = usePreferences()

  return (
    <motion.div
      ref={ref}
      onPointerMove={(e) => {
        const node = ref.current
        if (!node || e.pointerType !== "mouse") return
        const rect = node.getBoundingClientRect()
        node.style.setProperty("--spot-x", `${e.clientX - rect.left}px`)
        node.style.setProperty("--spot-y", `${e.clientY - rect.top}px`)
      }}
      whileHover={reducedMotion ? undefined : { y: -6 }}
      transition={{ type: "spring", stiffness: 260, damping: 22, mass: 0.6 }}
      className={cn(
        "group/card relative isolate rounded-xl transition-shadow duration-500",
        "[@media(hover:hover)]:hover:shadow-[0_24px_48px_-24px_rgb(26_10_14/0.45)]",
        className,
      )}
    >
      {children}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] opacity-0 transition-opacity duration-500 [background:radial-gradient(260px_circle_at_var(--spot-x,50%)_var(--spot-y,50%),rgb(var(--marz-rose-gold)/0.22),transparent_70%)] [@media(hover:hover)]:group-hover/card:opacity-100"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] opacity-0 ring-1 ring-rose-gold/50 transition-opacity duration-500 ring-inset [@media(hover:hover)]:group-hover/card:opacity-100"
      />
    </motion.div>
  )
}
