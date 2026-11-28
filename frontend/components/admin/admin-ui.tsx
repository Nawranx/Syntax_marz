"use client"

import { useState, type InputHTMLAttributes, type ReactNode } from "react"
import { Eye, EyeOff } from "lucide-react"
import { cn } from "@/lib/utils"
import { AdminModal } from "./admin-modal"

/** Call an admin API route; throws the server's message on failure. */
export async function adminRequest(url: string, init?: RequestInit) {
  const response = await fetch(url, init)
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.error || "Something went wrong.")
  return body
}

/** On/off switch in brand colours (Bordeaux when on). */
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (on: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-300 disabled:opacity-50",
        checked ? "bg-bordeaux" : "bg-dusk-mauve/60",
      )}
    >
      <span className={cn("absolute start-0.5 size-5 rounded-full bg-white shadow transition-transform duration-300", checked && "translate-x-5 rtl:-translate-x-5")} />
    </button>
  )
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "accent" | "gold" | "muted" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.6875rem] font-bold tracking-[0.06em] uppercase",
        tone === "neutral" && "bg-surface text-dark-grey ring-1 ring-grey/40",
        tone === "accent" && "bg-bordeaux text-blush",
        tone === "gold" && "bg-rose-gold text-ink",
        tone === "muted" && "bg-dusk-mauve/25 text-plum-grey",
      )}
    >
      {children}
    </span>
  )
}

/** Small icon button for card actions. */
export function IconButton({ label, onClick, children, danger }: { label: string; onClick: () => void; children: ReactNode; danger?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "grid size-9 place-items-center rounded-full ring-1 transition-colors duration-200 [&_svg]:size-4",
        danger ? "text-[#8f1f2a] ring-[#a3242f]/30 hover:bg-[#a3242f] hover:text-white" : "text-bordeaux ring-grey/50 hover:bg-bordeaux hover:text-blush",
      )}
    >
      {children}
    </button>
  )
}

/**
 * "Are you sure?" pop-up for deleting (or moving to the recycle bin): the button works only after ticking
 * "Yes, I'm sure".
 */
export function ConfirmDelete({
  open,
  onOpenChange,
  title,
  text,
  onConfirm,
  confirmLabel = "Delete",
  busyLabel = "Deleting…",
  typeToConfirm,
}: {
  /** Also make the person type this text (for deleting something big, like a collection with products). */
  typeToConfirm?: string
  confirmLabel?: string
  busyLabel?: string
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  text: ReactNode
  onConfirm: () => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [sure, setSure] = useState(false)
  const [typed, setTyped] = useState("")
  // Untick (and clear) every time it opens.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setSure(false)
      setTyped("")
    }
  }
  const typedOk = !typeToConfirm || typed.trim().toLowerCase() === typeToConfirm.trim().toLowerCase()
  return (
    <AdminModal
      open={open}
      onOpenChange={(next) => {
        if (!next) setError("")
        onOpenChange(next)
      }}
      size="sm"
      title={title}
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className="btn btn-filled btn-light text-xs">
            Cancel
          </button>
          <button
            type="button"
            disabled={busy || !sure || !typedOk}
            onClick={async () => {
              setBusy(true)
              setError("")
              try {
                await onConfirm()
                onOpenChange(false)
              } catch (err) {
                setError(err instanceof Error ? err.message : "Could not delete.")
              } finally {
                setBusy(false)
              }
            }}
            className="btn btn-filled text-xs text-white [--container:#a3242f] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {busy ? busyLabel : confirmLabel}
          </button>
        </>
      }
    >
      <div className="text-sm text-dark-grey">{text}</div>
      <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl bg-[#fafafa] px-4 py-3 text-sm font-bold ring-1 ring-grey/40">
        <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} className="size-4 accent-[#a3242f]" />
        Yes, I&apos;m sure
      </label>
      {typeToConfirm && (
        <label className="mt-3 grid gap-1.5 text-sm">
          <span>
            Type <strong className="text-light-black">{typeToConfirm}</strong> to confirm
          </span>
          <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} className="field" placeholder={typeToConfirm} />
        </label>
      )}
      {error && <p className="mt-3 rounded-lg bg-[#a3242f]/10 px-3 py-2 text-sm text-[#7d1a23]">{error}</p>}
    </AdminModal>
  )
}

export function ErrorNote({ children }: { children: ReactNode }) {
  if (!children) return null
  return (
    <p role="alert" className="rounded-lg bg-[#a3242f]/10 px-3 py-2 text-sm text-[#7d1a23]">
      {children}
    </p>
  )
}

export function Section({ title, description, action, children }: { title: string; description?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-[1.65rem] font-medium text-light-black">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-dark-grey">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

/** Password field with a show / hide eye button. */
export function PasswordInput({ className, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [visible, setVisible] = useState(false)
  return (
    <span className="relative block">
      <input {...props} type={visible ? "text" : "password"} className={cn("field w-full pe-12", className)} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        title={visible ? "Hide password" : "Show password"}
        className="absolute end-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-dark-grey transition-colors hover:bg-surface hover:text-bordeaux [&_svg]:size-[1.15rem]"
      >
        {visible ? <EyeOff strokeWidth={1.5} /> : <Eye strokeWidth={1.5} />}
      </button>
    </span>
  )
}
