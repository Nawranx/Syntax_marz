"use client"

import { IconBrandFacebook, IconBrandInstagram, IconBrandTiktok, IconBrandWhatsapp, IconBrandX, IconBrandYoutube } from "@tabler/icons-react"
import { Clock, Mail, MapPin, Phone } from "lucide-react"
import { useContact } from "@/components/providers/contact"
import { whatsappChatUrl } from "@/lib/order"
import type { Contact } from "@/lib/shop-types"
import { cn } from "@/lib/utils"

const SOCIALS: { key: keyof Contact; label: string; Icon: typeof IconBrandInstagram }[] = [
  { key: "instagram", label: "Instagram", Icon: IconBrandInstagram },
  { key: "facebook", label: "Facebook", Icon: IconBrandFacebook },
  { key: "tiktok", label: "TikTok", Icon: IconBrandTiktok },
  { key: "youtube", label: "YouTube", Icon: IconBrandYoutube },
  { key: "x", label: "X", Icon: IconBrandX },
]

/** "+60 12-345 6789"-ish display of the digits-only WhatsApp number. */
const showNumber = (digits: string) => (digits ? `+${digits}` : "")

/**
 * The shop's contact details from the dashboard (Contact): address, WhatsApp, phone, email, hours and social
 * links. Fields left empty there are simply not shown; with nothing set, nothing renders.
 */
export function ContactDetails({ className, compact }: { className?: string; compact?: boolean }) {
  const c = useContact()
  const rows = [
    c.address && {
      icon: <MapPin />,
      label: "Address",
      content: c.mapUrl ? (
        <a href={c.mapUrl} target="_blank" rel="noopener noreferrer" className="whitespace-pre-line hover:text-accent hover:underline">
          {c.address}
        </a>
      ) : (
        <span className="whitespace-pre-line">{c.address}</span>
      ),
    },
    c.whatsapp && {
      icon: <IconBrandWhatsapp />,
      label: "WhatsApp",
      content: (
        <a href={whatsappChatUrl(c.whatsapp)} target="_blank" rel="noopener noreferrer" className="hover:text-accent hover:underline">
          {showNumber(c.whatsapp)}
        </a>
      ),
    },
    c.phone && {
      icon: <Phone />,
      label: "Phone",
      content: (
        <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} className="hover:text-accent hover:underline">
          {c.phone}
        </a>
      ),
    },
    c.email && {
      icon: <Mail />,
      label: "Email",
      content: (
        <a href={`mailto:${c.email}`} className="break-all hover:text-accent hover:underline">
          {c.email}
        </a>
      ),
    },
    c.hours && { icon: <Clock />, label: "Opening hours", content: <span className="whitespace-pre-line">{c.hours}</span> },
  ].filter(Boolean) as { icon: React.ReactNode; label: string; content: React.ReactNode }[]
  const socials = SOCIALS.filter((s) => c[s.key])

  if (!rows.length && !socials.length) return null
  return (
    <div className={cn("grid gap-5", className)}>
      {rows.length > 0 && (
        <dl className={cn("grid gap-4", !compact && "s:grid-cols-2")}>
          {rows.map((row) => (
            <div key={row.label} className="flex gap-3">
              <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-another-light-grey text-bordeaux [&_svg]:size-[1.05rem] [&_svg]:stroke-[1.5]">
                {row.icon}
              </span>
              <div className="min-w-0 text-sm">
                <dt className="text-[0.6875rem] font-bold tracking-[0.1em] text-dark-grey uppercase">{row.label}</dt>
                <dd className="mt-0.5 text-light-black">{row.content}</dd>
              </div>
            </div>
          ))}
        </dl>
      )}
      {socials.length > 0 && (
        <ul aria-label="Follow Marz" className="flex flex-wrap gap-2">
          {socials.map(({ key, label, Icon }) => (
            <li key={key}>
              <a
                href={c[key]}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Marz on ${label}`}
                title={label}
                className="grid size-10 place-items-center rounded-full text-light-black ring-1 ring-grey/50 transition-colors duration-300 hover:bg-ink hover:text-rose-gold hover:ring-ink [&_svg]:size-[1.15rem]"
              >
                <Icon stroke={1.5} />
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
