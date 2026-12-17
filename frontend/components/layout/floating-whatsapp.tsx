"use client"

import { useEffect, useState } from "react"
import { Icon } from "@/components/icons/icon"
import { useContact } from "@/components/providers/contact"
import { whatsappChatUrl } from "@/lib/order"
import { cn } from "@/lib/utils"

const GREETING = "Hi, how can I help?"

/**
 * Floating WhatsApp button on every page: Oxblood Ink circle with the WhatsApp glyph in Rose Gold
 * (brand v2: platform glyphs in one brand colour). Hovering or focusing it pops a greeting bubble;
 * on touch screens the bubble shows once, a few seconds after the page opens. Opens a WhatsApp chat.
 */
export function FloatingWhatsApp() {
  const { whatsapp } = useContact()
  const [hinted, setHinted] = useState(false)

  useEffect(() => {
    if (!matchMedia("(hover: none)").matches) return
    const show = window.setTimeout(() => setHinted(true), 3000)
    const hide = window.setTimeout(() => setHinted(false), 8000)
    return () => {
      window.clearTimeout(show)
      window.clearTimeout(hide)
    }
  }, [])

  return (
    <a
      href={whatsappChatUrl(whatsapp)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat with Marz on WhatsApp: ${GREETING}`}
      className="group fixed end-[calc(1rem+env(safe-area-inset-right))] bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[9989] flex items-center m:end-6 m:bottom-6"
    >
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute end-[calc(100%+0.75rem)] top-1/2 origin-right -translate-y-1/2 rounded-2xl rounded-ee-sm bg-ink px-4 py-2.5 text-sm font-medium whitespace-nowrap text-blush shadow-[0_10px_30px_-10px_rgb(26_10_14/0.5)] ring-1 ring-rose-gold/30",
          "transition-[opacity,scale] duration-300 ease-[cubic-bezier(0.34,1.4,0.64,1)]",
          "group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100",
          hinted ? "scale-100 opacity-100" : "scale-90 opacity-0",
        )}
      >
        {GREETING}
      </span>
      <span className="grid size-12 place-items-center rounded-full bg-ink text-rose-gold shadow-[0_12px_30px_-8px_rgb(26_10_14/0.55),inset_0_1px_0_rgb(255_255_255/0.12)] ring-1 ring-rose-gold/40 transition-transform duration-300 group-hover:scale-105 group-active:scale-95 [&_svg]:size-6 m:size-14 m:[&_svg]:size-7">
        <Icon type="whatsapp" />
      </span>
    </a>
  )
}
