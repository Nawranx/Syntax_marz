import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Linear ramp from `from` to `to` between scroll progress `start` and `end`, for `useTransform`.
 * A function transform (rather than keyframe arrays) keeps framer-motion from handing opacity
 * to a native scroll timeline, which ignores the element's own scroll range.
 */
export function ramp(start: number, end: number, from: number, to: number) {
  return (p: number) => from + (to - from) * Math.min(Math.max((p - start) / (end - start), 0), 1)
}
