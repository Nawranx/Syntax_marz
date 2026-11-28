"use client"

import { useState } from "react"
import Link from "next/link"
import { BrandIcon } from "@/components/icons/brand-icon"
import { Icon } from "@/components/icons/icon"
import { ContactDetails } from "@/components/layout/contact-details"
import { useContact } from "@/components/providers/contact"
import { whatsappMessageUrl } from "@/lib/order"
import { localPath, ROUTES } from "@/lib/site"

/** Brand form field style, defined in globals.css (.field). */
const FIELD = "field"

type Sent = { name: string; url: string }

/**
 * Contact form: the message is saved for the admin's Messages page, then the page thanks the visitor and
 * offers to continue the conversation on WhatsApp.
 */
export function GetInTouchPage() {
  const { whatsapp } = useContact()
  const [sent, setSent] = useState<Sent | null>(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState("")

  return (
    <main id="main">
      <section className="full-grid bg-surface px-[8vw] py-[clamp(3rem,10vw,6rem)]">
        <div className="col-[main] m:col-[col_3/span_8]">
          <p className="surtitle70 mb-3 flex items-center gap-2 text-kicker [&_svg]:size-4">
            <BrandIcon type="contact" />
            Contact
          </p>
          <h1 className="headline50 mb-4">Get in touch</h1>
          <p className="body40 mb-10 max-w-xl text-dark-grey m:text-lg">
            Ask us about a watch from your wishlist, or any question about the Marz collection.
          </p>
          <ContactDetails className="mb-10 max-w-2xl" />

          {sent ? (
            <div role="status" className="max-w-xl rounded-xl bg-white p-8 ring-1 ring-grey/40">
              <span className="mb-4 grid size-12 place-items-center rounded-full bg-ink text-rose-gold [&_svg]:size-6">
                <BrandIcon type="contact" />
              </span>
              <h2 className="headline40 mb-2">Thank you, {sent.name}!</h2>
              <p className="body40 mb-6 text-dark-grey m:text-lg">
                We have received your message and will reply by email as soon as we can. For a quicker answer, you can
                also chat with us on WhatsApp.
              </p>
              <div className="flex flex-wrap gap-3">
                <a href={sent.url} target="_blank" rel="noopener noreferrer" className="btn btn-filled btn-dark inline-flex items-center gap-2 text-sm [&_svg]:size-4">
                  <Icon type="whatsapp" />
                  Chat on WhatsApp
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
              onSubmit={async (e) => {
                e.preventDefault()
                const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
                setSending(true)
                setError("")
                try {
                  const response = await fetch("/api/messages", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(data),
                  })
                  if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || "Your message could not be sent.")
                  const name = data.name.trim()
                  const text = `Hello Marz, my name is ${name} (${data.email.trim()}).\n\n${data.message.trim()}`
                  setSent({ name, url: whatsappMessageUrl(whatsapp, text) })
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Your message could not be sent.")
                } finally {
                  setSending(false)
                }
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
              {/* Hidden from people: bots that fill every field are ignored. */}
              <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
              {error && (
                <p role="alert" className="legend100 rounded-lg bg-[#a3242f]/10 px-4 py-3 text-[#7d1a23]">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={sending}
                className="btn btn-filled btn-dark inline-flex w-fit items-center gap-2 text-sm disabled:opacity-60 [&_svg]:size-4"
              >
                <BrandIcon type="contact" />
                {sending ? "Sending…" : "Send message"}
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  )
}
