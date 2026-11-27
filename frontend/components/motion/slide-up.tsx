"use client"

import { useRef } from "react"
import { type HTMLMotionProps, motion, useInView, type Variants } from "framer-motion"
import { usePreferences } from "@/components/providers/preferences"

/** Text reveal of the reference (ref: animations/slideUp.js). */
export const slideUp: Variants = {
  show: { opacity: 1, y: 0, transition: { delay: 0.2, ease: "easeOut", duration: 0.4 } },
  hide: { opacity: 0, y: 50 },
}

/**
 * Block that rises 50px into place when it reaches the viewport and drops back out when the page
 * is scrolled back above it. The in-view zone extends one screen upwards, so blocks already scrolled
 * past stay shown (ref: push/BlockText.js, useInView margin "100% 0% 0% 0%").
 */
export function SlideUp({ children, ...props }: HTMLMotionProps<"div">) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { margin: "100% 0px 0px 0px" })
  const { reducedMotion } = usePreferences()

  return (
    <motion.div ref={ref} variants={slideUp} initial="hide" animate={reducedMotion || inView ? "show" : "hide"} {...props}>
      {children}
    </motion.div>
  )
}
