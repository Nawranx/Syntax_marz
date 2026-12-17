"use client"

import type { ReactNode } from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description?: ReactNode
  children: ReactNode
  /** Buttons at the bottom of the card. */
  footer?: ReactNode
  size?: "sm" | "md" | "lg"
}

/**
 * Pop-up card in the middle of the screen over a softly blurred page (like the shop's menu), used by the
 * checkout and the admin,
 * rising in; closes with Escape, the close button or a click outside.
 */
export function CenterModal({ open, onOpenChange, title, description, children, footer, size = "md" }: Props) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-[10000] bg-ink/35 backdrop-blur-[6px] transition-opacity duration-300 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <DialogPrimitive.Popup
          className="fixed inset-0 z-[10001] grid place-items-center overflow-y-auto p-4 outline-none transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] data-[ending-style]:translate-y-4 data-[ending-style]:opacity-0 data-[starting-style]:translate-y-4 data-[starting-style]:opacity-0 max-m:place-items-end max-m:overflow-hidden max-m:p-0 max-m:pt-[max(1rem,env(safe-area-inset-top))] m:p-8"
          onClick={(e) => {
            if (e.target === e.currentTarget) onOpenChange(false)
          }}
        >
          <div
            className={cn(
              "relative flex max-h-[min(90vh,60rem)] w-full flex-col overflow-hidden rounded-2xl bg-white max-m:max-h-full max-m:rounded-b-none max-m:pb-[env(safe-area-inset-bottom)] shadow-[0_30px_80px_-20px_rgb(26_10_14/0.55)] ring-1 ring-grey/40",
              size === "sm" && "max-w-md",
              size === "md" && "max-w-2xl",
              size === "lg" && "max-w-4xl",
            )}
          >
            <div className="flex items-start justify-between gap-4 border-b border-grey/30 px-6 pt-5 pb-4">
              <div>
                <DialogPrimitive.Title className="font-[family-name:var(--font-display)] text-2xl font-medium text-light-black">{title}</DialogPrimitive.Title>
                {description && <DialogPrimitive.Description className="mt-1 text-sm text-dark-grey">{description}</DialogPrimitive.Description>}
              </div>
              <DialogPrimitive.Close aria-label="Close" className="btn-icon btn-light shrink-0 [&_svg]:size-4">
                <X strokeWidth={1.5} />
              </DialogPrimitive.Close>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5">{children}</div>
            {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-grey/30 bg-surface/60 px-6 py-4">{footer}</div>}
          </div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
