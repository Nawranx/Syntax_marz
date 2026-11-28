"use client"

import { useState } from "react"
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react"
import { Icon } from "@/components/icons/icon"
import { CenterModal } from "@/components/ui/center-modal"
import type { CartLine } from "@/lib/cart"
import { formatPrice } from "@/lib/money"
import { useContact } from "@/components/providers/contact"
import { orderWhatsAppUrl, type OrderSummary } from "@/lib/order-message"
import { cn } from "@/lib/utils"

type Fields = { name: string; phone: string; email: string; address: string; notes: string }
const EMPTY: Fields = { name: "", phone: "", email: "", address: "", notes: "" }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE = /^\+?[\d\s()-]{7,20}$/

function validate(f: Fields) {
  const errors: Partial<Record<keyof Fields, string>> = {}
  if (!f.name.trim()) errors.name = "Please enter your full name."
  if (!PHONE.test(f.phone.trim()) || f.phone.replace(/\D/g, "").length < 7) errors.phone = "Please enter a valid WhatsApp or contact number."
  if (!EMAIL.test(f.email.trim())) errors.email = "Please enter a valid email address."
  if (f.address.trim().length < 5) errors.address = "Please enter your full delivery address."
  return errors
}

const newKey = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`)

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  lines: CartLine[]
  total: number
  count: number
  /** Called once the order is saved: the cart is emptied. */
  onPlaced: () => void
}

/**
 * Checkout, as a pop-up over the cart: customer details next to the order summary, then the thank-you screen
 * with "Send Order via WhatsApp". The order is saved before the WhatsApp step; one checkout key per attempt
 * means a double click or a retry after an error never creates a second order.
 */
export function CheckoutModal({ open, onOpenChange, lines, total, count, onPlaced }: Props) {
  const { whatsapp } = useContact()
  const [fields, setFields] = useState<Fields>(EMPTY)
  const [touched, setTouched] = useState<Partial<Record<keyof Fields, boolean>>>({})
  const [serverErrors, setServerErrors] = useState<Partial<Record<keyof Fields, string>>>({})
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [key, setKey] = useState(newKey)
  const [placed, setPlaced] = useState<OrderSummary | null>(null)

  const errors = { ...validate(fields), ...serverErrors }
  const show = (name: keyof Fields) => (touched[name] ? errors[name] : undefined)

  const set = (name: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFields((f) => ({ ...f, [name]: e.target.value }))
    setServerErrors((s) => ({ ...s, [name]: undefined }))
  }

  const close = (next: boolean) => {
    if (submitting) return
    onOpenChange(next)
    if (!next && placed) {
      // Start fresh for the next order.
      setPlaced(null)
      setFields(EMPTY)
      setTouched({})
      setKey(newKey())
    }
  }

  const submit = async () => {
    setTouched({ name: true, phone: true, email: true, address: true })
    if (Object.keys(validate(fields)).length || submitting || !lines.length) return
    setSubmitting(true)
    setError("")
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key,
          customer: fields,
          items: lines.map((l) => ({ slug: l.slug, colour: l.colour, quantity: l.quantity })),
        }),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) {
        if (body.errors) setServerErrors(body.errors)
        throw new Error(body.error || "Your order could not be sent.")
      }
      setPlaced(body.order)
      onPlaced()
    } catch (err) {
      // The same key is kept, so trying again can't create a second order.
      setError(err instanceof Error && err.message !== "Failed to fetch" ? err.message : "We couldn't reach the shop. Check your connection and try again.")
    } finally {
      setSubmitting(false)
    }
  }

  if (placed) {
    return (
      <CenterModal open={open} onOpenChange={close} size="sm" title="Order submitted">
        <div className="grid justify-items-center gap-4 py-2 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-ink text-rose-gold [&_svg]:size-8">
            <CheckCircle2 strokeWidth={1.5} />
          </span>
          <p className="font-[family-name:var(--font-display)] text-2xl leading-snug text-light-black">Thank you for your order!</p>
          <p className="text-sm leading-relaxed text-dark-grey">
            Your order has been successfully submitted. Please send your order details through WhatsApp to complete your order.
          </p>
          <div className="w-full rounded-xl bg-surface px-4 py-3 text-sm ring-1 ring-grey/40">
            <p className="text-xs tracking-[0.1em] text-dark-grey uppercase">Order ID</p>
            <p className="text-lg font-bold tracking-wide text-bordeaux">{placed.id}</p>
            <p className="text-xs text-dark-grey">Total {formatPrice(placed.total)}</p>
          </div>
          <a
            href={orderWhatsAppUrl(placed, whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-filled btn-dark w-full gap-2 text-sm [&_svg]:size-4"
          >
            <Icon type="whatsapp" />
            Send Order via WhatsApp
          </a>
          <p className="text-xs text-dark-grey">WhatsApp opens with your order typed in: press Send there to complete it.</p>
          <button type="button" onClick={() => close(false)} className="text-sm font-bold text-accent underline-offset-4 hover:underline">
            Close
          </button>
        </div>
      </CenterModal>
    )
  }

  const input = (name: keyof Fields, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <label className="grid gap-1.5">
      <span className="text-sm font-bold">
        {label} <span className="text-bordeaux">*</span>
      </span>
      <input
        {...props}
        name={name}
        value={fields[name]}
        onChange={set(name)}
        onBlur={() => setTouched((t) => ({ ...t, [name]: true }))}
        aria-invalid={Boolean(show(name))}
        aria-describedby={show(name) ? `${name}-error` : undefined}
        className={cn("field", show(name) && "border-[#a3242f]")}
      />
      {show(name) && (
        <span id={`${name}-error`} className="text-xs text-[#8f1f2a]">
          {show(name)}
        </span>
      )}
    </label>
  )

  return (
    <CenterModal
      open={open}
      onOpenChange={close}
      size="lg"
      title="Checkout"
      description="Enter your details and review your order. Fields marked * are required."
      footer={
        <>
          <button type="button" disabled={submitting} onClick={() => close(false)} className="btn btn-filled btn-light gap-2 text-xs disabled:opacity-50 [&_svg]:size-4">
            <ArrowLeft strokeWidth={1.75} />
            Back to Cart
          </button>
          <button type="button" disabled={submitting || !lines.length} onClick={submit} className="btn btn-filled btn-dark gap-2 text-xs disabled:opacity-60 [&_svg]:size-4">
            {submitting && <Loader2 className="animate-spin" strokeWidth={2} />}
            {submitting ? "Submitting…" : `Submit Order · ${formatPrice(total)}`}
          </button>
        </>
      }
    >
      <div className="grid gap-6 l:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
          className="grid content-start gap-4"
        >
          <h3 className="text-xs font-bold tracking-[0.1em] text-kicker uppercase">Your details</h3>
          {input("name", "Full name", { autoComplete: "name", placeholder: "Your full name", maxLength: 120 })}
          <div className="grid gap-4 s:grid-cols-2">
            {input("phone", "WhatsApp / contact number", { type: "tel", autoComplete: "tel", inputMode: "tel", placeholder: "e.g. 60123456789", maxLength: 30 })}
            {input("email", "Email address", { type: "email", autoComplete: "email", placeholder: "you@example.com", maxLength: 200 })}
          </div>
          <label className="grid gap-1.5">
            <span className="text-sm font-bold">
              Delivery address <span className="text-bordeaux">*</span>
            </span>
            <textarea
              name="address"
              rows={3}
              value={fields.address}
              onChange={set("address")}
              onBlur={() => setTouched((t) => ({ ...t, address: true }))}
              autoComplete="street-address"
              placeholder="Street, city, postcode"
              maxLength={600}
              aria-invalid={Boolean(show("address"))}
              className={cn("field resize-y py-3", show("address") && "border-[#a3242f]")}
            />
            {show("address") && <span className="text-xs text-[#8f1f2a]">{show("address")}</span>}
          </label>
          <label className="grid gap-1.5">
            <span className="text-sm font-bold">
              Additional notes <span className="font-normal text-dark-grey">(optional)</span>
            </span>
            <textarea name="notes" rows={2} value={fields.notes} onChange={set("notes")} placeholder="e.g. Please deliver in the evening." maxLength={1000} className="field resize-y py-3" />
          </label>
          {/* Lets Enter submit from a field. */}
          <button type="submit" hidden aria-hidden tabIndex={-1} />
        </form>

        <aside className="grid content-start gap-3 rounded-2xl bg-surface p-4 ring-1 ring-grey/40">
          <h3 className="text-xs font-bold tracking-[0.1em] text-kicker uppercase">
            Order summary · {count} {count === 1 ? "item" : "items"}
          </h3>
          <ul className="grid gap-3">
            {lines.map((line) => (
              <li key={`${line.slug}:${line.colour}`} className="flex gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={line.image} alt="" className="product-photo size-14 shrink-0 rounded-lg bg-white object-contain p-1 ring-1 ring-grey/30" />
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-bold">{line.watch.name}</p>
                  <p className="truncate text-xs text-dark-grey">{line.colourName}</p>
                  <p className="text-xs text-dark-grey">
                    {line.quantity} × {formatPrice(line.unitPrice)}
                  </p>
                </div>
                <span className="text-sm font-bold tabular-nums">{formatPrice(line.subtotal)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-1 flex items-baseline justify-between border-t border-grey/40 pt-3">
            <span className="text-sm font-bold">Total</span>
            <span className="font-[family-name:var(--font-display)] text-2xl text-bordeaux tabular-nums">{formatPrice(total)}</span>
          </div>
        </aside>
      </div>
      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-[#a3242f]/10 px-4 py-3 text-sm text-[#7d1a23]">
          {error} Your cart is safe; you can submit again.
        </p>
      )}
    </CenterModal>
  )
}
