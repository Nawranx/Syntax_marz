"use client"

import { useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { IconBrandFacebook, IconBrandInstagram, IconBrandTiktok, IconBrandWhatsapp, IconBrandX, IconBrandYoutube } from "@tabler/icons-react"
import { Check, Clock, Mail, MapPin, Phone } from "lucide-react"
import { ContactDetails } from "@/components/layout/contact-details"
import { ContactProvider } from "@/components/providers/contact"
import type { Contact } from "@/lib/shop-types"
import { ErrorNote } from "./admin-ui"

type FieldDef = { key: keyof Contact; label: string; icon: ReactNode; placeholder: string; hint?: string; multiline?: boolean; type?: string }

const SHOP: FieldDef[] = [
  {
    key: "whatsapp",
    label: "WhatsApp number",
    icon: <IconBrandWhatsapp stroke={1.5} />,
    placeholder: "60123456789",
    hint: "Country code and number, digits only. Every WhatsApp button on the site (orders, chat, checkout) uses it.",
    type: "tel",
  },
  { key: "phone", label: "Phone", icon: <Phone strokeWidth={1.5} />, placeholder: "+60 3-1234 5678", type: "tel" },
  { key: "email", label: "Email", icon: <Mail strokeWidth={1.5} />, placeholder: "hello@marz.my", type: "email" },
  { key: "hours", label: "Opening hours", icon: <Clock strokeWidth={1.5} />, placeholder: "Mon–Sat, 10am–8pm", multiline: true },
  { key: "address", label: "Address", icon: <MapPin strokeWidth={1.5} />, placeholder: "Street, city, postcode", multiline: true },
  { key: "mapUrl", label: "Map link", icon: <MapPin strokeWidth={1.5} />, placeholder: "https://maps.google.com/…", hint: "Optional: the address opens this map." },
]

const SOCIAL: FieldDef[] = [
  { key: "instagram", label: "Instagram", icon: <IconBrandInstagram stroke={1.5} />, placeholder: "https://instagram.com/marz" },
  { key: "facebook", label: "Facebook", icon: <IconBrandFacebook stroke={1.5} />, placeholder: "https://facebook.com/marz" },
  { key: "tiktok", label: "TikTok", icon: <IconBrandTiktok stroke={1.5} />, placeholder: "https://tiktok.com/@marz" },
  { key: "youtube", label: "YouTube", icon: <IconBrandYoutube stroke={1.5} />, placeholder: "https://youtube.com/@marz" },
  { key: "x", label: "X", icon: <IconBrandX stroke={1.5} />, placeholder: "https://x.com/marz" },
]

/**
 * Contact (admin and staff): the shop's address, WhatsApp, phone, email, hours and social links, shown in the
 * footer and on the Get in touch page; the WhatsApp number drives every WhatsApp button. Empty fields are hidden.
 */
export function ContactManager({ contact }: { contact: Contact }) {
  const router = useRouter()
  const [values, setValues] = useState<Contact>(contact)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState("")
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const changed = (Object.keys(values) as (keyof Contact)[]).some((k) => values[k] !== contact[k])

  const save = async () => {
    setBusy(true)
    setError("")
    setErrors({})
    setSaved(false)
    const response = await fetch("/api/admin/contact", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) })
    const data = await response.json().catch(() => ({}))
    setBusy(false)
    if (!response.ok) {
      setError(data.error || "Could not save.")
      setErrors(data.errors ?? {})
      return
    }
    setValues({ ...values, ...data.contact })
    setSaved(true)
    router.refresh()
  }

  const field = (def: FieldDef) => (
    <label key={def.key} className="grid gap-1.5">
      <span className="flex items-center gap-2 text-sm font-bold [&_svg]:size-4 [&_svg]:text-bordeaux">
        {def.icon}
        {def.label}
      </span>
      {def.multiline ? (
        <textarea
          value={values[def.key]}
          onChange={(e) => setValues((v) => ({ ...v, [def.key]: e.target.value }))}
          rows={3}
          placeholder={def.placeholder}
          className="field resize-y py-3"
        />
      ) : (
        <input
          value={values[def.key]}
          type={def.type ?? "url"}
          onChange={(e) => setValues((v) => ({ ...v, [def.key]: e.target.value }))}
          placeholder={def.placeholder}
          className="field"
        />
      )}
      {errors[def.key] ? <span className="text-xs text-[#7d1a23]">{errors[def.key]}</span> : def.hint ? <span className="text-xs text-dark-grey">{def.hint}</span> : null}
    </label>
  )

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="grid gap-6">
        <section className="rounded-2xl bg-white p-5 ring-1 ring-grey/40 m:p-6">
          <h2 className="font-[family-name:var(--font-display)] text-[1.65rem] font-medium">Shop details</h2>
          <p className="mb-5 text-sm text-dark-grey">Shown in the footer and on the Get in touch page.</p>
          <div className="grid gap-4 m:grid-cols-2">{SHOP.map(field)}</div>
        </section>
        <section className="rounded-2xl bg-white p-5 ring-1 ring-grey/40 m:p-6">
          <h2 className="font-[family-name:var(--font-display)] text-[1.65rem] font-medium">Social media</h2>
          <p className="mb-5 text-sm text-dark-grey">Links to your pages. Leave any empty to hide its icon.</p>
          <div className="grid gap-4 m:grid-cols-2">{SOCIAL.map(field)}</div>
        </section>
        <ErrorNote>{error}</ErrorNote>
        <div className="flex items-center gap-3">
          <button type="button" disabled={busy || !changed} onClick={save} className="btn btn-filled btn-dark text-xs disabled:opacity-50">
            {busy ? "Saving…" : "Save contact details"}
          </button>
          {saved && !changed && (
            <span className="flex items-center gap-1.5 text-sm text-[#24553a] [&_svg]:size-4">
              <Check strokeWidth={2} />
              Saved: the site is updated.
            </span>
          )}
        </div>
      </div>

      <aside className="h-fit rounded-2xl bg-white p-5 ring-1 ring-grey/40 m:p-6 xl:sticky xl:top-6">
        <h2 className="font-[family-name:var(--font-display)] text-[1.65rem] font-medium">Preview</h2>
        <p className="mb-5 text-sm text-dark-grey">How the details appear on the site.</p>
        <ContactProvider contact={values}>
          <ContactDetails compact />
        </ContactProvider>
        {!(Object.keys(values) as (keyof Contact)[]).some((k) => values[k]) && <p className="text-sm text-dark-grey">Nothing to show yet.</p>}
      </aside>
    </div>
  )
}
