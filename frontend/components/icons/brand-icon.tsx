import type { SVGProps } from "react"
import { cn } from "@/lib/utils"

/**
 * MARZ line icons (brand kit 05_Icons): 24×24, 1.5px stroke, rounded ends, one colour taken from the text
 * colour (Bordeaux on light, Rose Gold or Blush on dark). `search`, `heart` and `bag` are drawn in the same
 * style for the top bar, so no icon of another style is mixed in.
 */
const ICONS = {
  watches: (
    <>
      <circle cx="12" cy="12" r="5.5" />
      <path d="M9 6.8 9.6 3h4.8l.6 3.8M9 17.2l.6 3.8h4.8l.6-3.8M12 9.6V12l1.8 1.2" />
    </>
  ),
  newIn: <path d="M12 3c0 5 1 8 9 9-8 1-9 4-9 9 0-5-1-8-9-9 8-1 9-4 9-9z" />,
  gifting: (
    <>
      <rect x="4" y="9" width="16" height="4" />
      <path d="M5 13v8h14v-8M12 9v12M12 9c-2 0-4.5-1-4.5-2.7 0-1.5 2-1.9 3.1-.7.8.9 1.4 3.4 1.4 3.4s.6-2.5 1.4-3.4c1.1-1.2 3.1-.8 3.1.7C16.5 8 14 9 12 9z" />
    </>
  ),
  care: <path d="M12 3.5S6 10 6 14a6 6 0 0 0 12 0c0-4-6-10.5-6-10.5z" />,
  reviews: <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" />,
  shipping: (
    <>
      <path d="M3 6.5h11V16H3zM14 9.5h3.5l3 3.3V16H14" />
      <circle cx="7" cy="17.5" r="1.8" />
      <circle cx="17" cy="17.5" r="1.8" />
    </>
  ),
  faq: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.6 9.6a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2 1-1.2 1.8v.6M12 16.6v.1" />
    </>
  ),
  contact: (
    <>
      <rect x="3.5" y="6" width="17" height="12" rx="1.5" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="m15 15 5.5 5.5" />
    </>
  ),
  heart: <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" />,
  bag: (
    <>
      <path d="M5.5 8h13l-1 12.5h-11L5.5 8z" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </>
  ),
} as const

export type BrandIconName = keyof typeof ICONS

export function BrandIcon({
  type,
  filled,
  className,
  ...rest
}: Omit<SVGProps<SVGSVGElement>, "type"> & { type: BrandIconName; filled?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("pointer-events-none shrink-0", className)}
      {...rest}
    >
      {ICONS[type]}
    </svg>
  )
}
