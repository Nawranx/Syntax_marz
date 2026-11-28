"use client"

import { useId, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { cn } from "@/lib/utils"

export type AccordionItem = { id: string; title: string; body: string }

/** The spring every part of the accordion moves with (height, fade and the plus turning into a minus). */
const SPRING = { type: "spring", stiffness: 500, damping: 60, mass: 1 } as const

/**
 * Stacked question cards in a thin translucent frame; one opens at a time (tap again to close). The round
 * button's two bars turn a plus into a minus. `tone` "dark" is Oxblood Ink cards, "light" white cards.
 */
export function Accordion({ items, tone = "dark", className }: { items: AccordionItem[]; tone?: "dark" | "light"; className?: string }) {
  const [open, setOpen] = useState<string | null>(null)
  const base = useId()
  const dark = tone === "dark"

  return (
    <div className={cn("mx-auto flex w-full max-w-[50rem] flex-col gap-[2px] overflow-hidden rounded-[26px] p-1", dark ? "bg-blush/[0.08]" : "bg-ink/[0.05]", className)}>
      {items.map((item) => {
        const isOpen = open === item.id
        const panel = `${base}-${item.id}`
        return (
          <motion.div
            key={item.id}
            layout
            transition={SPRING}
            className={cn(
              "relative rounded-[24px] ring-1 ring-inset",
              dark ? "bg-[#22101a] text-porcelain ring-blush/[0.08]" : "bg-white text-light-black ring-ink/[0.06]",
            )}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={panel}
              onClick={() => setOpen(isOpen ? null : item.id)}
              className="flex w-full cursor-pointer items-center gap-3 p-5 text-start s:p-6"
            >
              <span className="flex-1 text-[1.0625rem] leading-[1.4] font-medium tracking-[-0.02em] s:text-lg">{item.title}</span>
              <span
                aria-hidden
                className={cn("relative grid size-7 shrink-0 place-items-center rounded-full", dark ? "bg-blush/[0.08]" : "bg-ink/[0.06]")}
              >
                <motion.span
                  className={cn("absolute h-3 w-px", dark ? "bg-rose-gold" : "bg-bordeaux")}
                  initial={false}
                  animate={{ rotate: isOpen ? 90 : -90 }}
                  transition={SPRING}
                />
                <motion.span
                  className={cn("absolute h-3 w-px", dark ? "bg-rose-gold" : "bg-bordeaux")}
                  initial={false}
                  animate={{ rotate: isOpen ? 90 : -180 }}
                  transition={SPRING}
                />
              </span>
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panel}
                  role="region"
                  key="answer"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={SPRING}
                  className="overflow-hidden"
                >
                  <div className={cn("space-y-3 px-5 pb-5 text-base leading-[1.55] tracking-[-0.01em] whitespace-pre-line s:px-6 s:pb-6", dark ? "text-porcelain/80" : "text-dark-grey")}>
                    {item.body}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )
      })}
    </div>
  )
}
