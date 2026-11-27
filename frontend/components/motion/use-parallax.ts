"use client"

import type { RefObject } from "react"
import { useScroll, useTransform } from "framer-motion"

/**
 * Vertical drift of a picture while its section crosses the viewport: from 10% down to 10% up
 * (ref: hooks/useParallax.js). Used with scale 1.2 so the edges never show.
 */
export function useParallax(ref: RefObject<HTMLElement | null>) {
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] })
  return useTransform(scrollYProgress, (p) => `${10 - 20 * p}%`)
}
