"use client"

import { useState } from "react"
import Link from "next/link"
import { BrandIcon } from "@/components/icons/brand-icon"
import { Icon } from "@/components/icons/icon"
import { whatsappMessageUrl } from "@/lib/order"
import { localPath, ROUTES } from "@/lib/site"

/** Brand form field style, defined in globals.css (.field). */
const FIELD = "field"

type Sent = { name: string; url: string }

/**
 * Contact form. There is no mail server, so sending opens WhatsApp with the message ready to send, and the
 * page thanks the visitor and tells them to press send there (with a button to open it again).
 */
export function GetInTouchPage() {
  const [sent, setSent] = useState<Sent | null>(null)

  return (
    <main id="main">
      <section className="full-grid bg-surface px-[var(--outer-margin)] py-[clamp(3rem,10vw,6rem)]">
        <div className="col-[main] m:col-[col_3/span_8]">
          <p className="surtitle70 mb-3 flex items-center gap-2 text-kicker [&_svg]:size-4">
            <BrandIcon type="contact" />
            Contact
          </p>
          <h1 className="headline50 mb-4">Get in touch</h1>
          <p className="body40 mb-10 max-w-xl text-dark-grey m:text-lg">
            Ask us about a watch from your cart or wishlist, or any question about the Marz collection.
          </p>

          {sent ? (
            <div role="status" className="max-w-xl rounded-xl bg-white p-8 ring-1 ring-grey/40">
              <span className="mb-4 grid size-12 place-items-center rounded-full bg-ink text-rose-gold [&_svg]:size-6">
                <BrandIcon type="contact" />
              </span>
              <h2 className="headline40 mb-2">Thank you, {sent.name}!</h2>
              <p className="body40 mb-6 text-dark-grey m:text-lg">
                Your message is ready in WhatsApp: press send there and we will reply as soon as we can.
              </p>
              <div className="flex flex-wrap gap-3">
                <a href={sent.url} target="_blank" rel="noopener noreferrer" className="btn btn-filled btn-dark inline-flex items-center gap-2 text-sm [&_svg]:size-4">
                  <Icon type="whatsapp" />
                  Open WhatsApp again
                </a>
                <button type="button" onClick={() => setSent(null)} className="btn btn-filled btn-light text-sm">
                  Write another message
                </button>
              </div>
              <Link
                href={localPath(ROUTES.collection)}
                className="legend100 mt-6 inline-flex items-center gap-2 font-bold text-accent decoration-rose-gold underline-offset-4 hover:underline [&_svg]:size-3"
              >
                Back to the collection
                <Icon type="chevron" className="rtl:-scale-x-100" />
              </Link>
            </div>
          ) : (
            <form
              className="grid max-w-xl gap-5"
              onSubmit={(e) => {
                e.preventDefault()
                const data = new FormData(e.currentTarget)
                const name = String(data.get("name") ?? "").trim()
                const text = `Hello Marz, my name is ${name} (${String(data.get("email") ?? "").trim()}).\n\n${String(data.get("message") ?? "").trim()}`
                const url = whatsappMessageUrl(text)
                window.open(url, "_blank", "noopener,noreferrer")
                setSent({ name, url })
              }}
            >
              <label className="grid gap-2">
                <span className="legend100 font-bold">Name</span>
                <input required name="name" className={FIELD} autoComplete="name" placeholder="Your name" />
              </label>
              <label className="grid gap-2">
                <span className="legend100 font-bold">Email</span>
                <input required type="email" name="email" className={FIELD} autoComplete="email" placeholder="you@example.com" />
              </label>
              <label className="grid gap-2">
                <span className="legend100 font-bold">Message</span>
                <textarea required name="message" rows={5} className={`${FIELD} resize-y py-3`} placeholder="How can we help?" />
              </label>
              <button type="submit" className="btn btn-filled btn-dark inline-flex w-fit items-center gap-2 text-sm [&_svg]:size-4">
                <Icon type="whatsapp" />
                Send message
              </button>
              <p className="legend90 text-dark-grey">Sending opens WhatsApp with your message ready to send.</p>
            </form>
          )}
        </div>
      </section>
    </main>
  )
}
