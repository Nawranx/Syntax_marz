import Link from "next/link"
import { BrandIcon } from "@/components/icons/brand-icon"
import { Accordion, type AccordionItem } from "@/components/help/accordion"
import { formatDate } from "@/lib/format"
import type { Faq, Policy } from "@/lib/shop-types"
import { localPath, ROUTES } from "@/lib/site"

/**
 * Policy text from the dashboard as accordion items: each "## Heading" starts an item; text before the
 * first heading becomes an opening item titled after the policy.
 */
function policyItems(policy: Policy): AccordionItem[] {
  const items: AccordionItem[] = []
  let current: AccordionItem | null = null
  for (const line of policy.body.split(/\r?\n/)) {
    const heading = line.match(/^##\s+(.+)/)
    if (heading) {
      current = { id: `${policy.id}-${items.length}`, title: heading[1].trim(), body: "" }
      items.push(current)
    } else {
      if (!current) {
        if (!line.trim()) continue
        current = { id: `${policy.id}-${items.length}`, title: policy.title, body: "" }
        items.push(current)
      }
      current.body += `${line}\n`
    }
  }
  return items.map((item) => ({ ...item, body: item.body.trim() })).filter((item) => item.body)
}

const SECTIONS = [
  { id: "faq", label: "FAQ" },
  { id: "privacy", label: "Privacy policy" },
  { id: "terms", label: "Terms and conditions" },
]

/** Help page: frequently asked questions first, then the privacy policy and the terms, all edited in the dashboard. */
export function HelpPage({ faqs, policies }: { faqs: Faq[]; policies: Policy[] }) {
  const faqItems: AccordionItem[] = faqs.map((f) => ({ id: f.id, title: f.question, body: f.answer }))
  return (
    <main id="main">
      <section className="full-grid bg-white px-[8vw] pt-[clamp(3rem,9vw,5.5rem)] pb-10">
        <div className="col-[main] text-center">
          <p className="surtitle70 mb-3 inline-flex items-center gap-2 text-kicker [&_svg]:size-4">
            <BrandIcon type="faq" />
            Help
          </p>
          <h1 className="headline50 mb-4">Questions, privacy and terms</h1>
          <p className="body40 mx-auto mb-8 max-w-xl text-dark-grey m:text-lg">
            Answers to common questions, how we look after your details and the terms of ordering from Marz.
          </p>
          <nav aria-label="On this page" className="flex flex-wrap justify-center gap-2">
            {SECTIONS.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="btn btn-filled btn-light text-xs">
                {s.label}
              </a>
            ))}
          </nav>
        </div>
      </section>

      {/* 1. FAQ: dark band, like the reference design */}
      <section id="faq" className="dark-theme full-grid scroll-mt-24 bg-ink px-4 py-[clamp(3rem,8vw,5rem)] s:px-[8vw]">
        <div className="col-[main]">
          <h2 className="headline40 mb-2 text-center text-porcelain">Frequently asked questions</h2>
          <p className="mb-8 text-center text-sm text-porcelain/70">Tap a question to see the answer.</p>
          {faqItems.length ? (
            <Accordion items={faqItems} tone="dark" />
          ) : (
            <p className="text-center text-porcelain/70">No questions yet.</p>
          )}
          <p className="mt-8 text-center text-sm text-porcelain/70">
            Still have a question?{" "}
            <Link href={localPath(ROUTES.getInTouch)} className="font-bold text-rose-gold underline-offset-4 hover:underline">
              Get in touch
            </Link>
          </p>
        </div>
      </section>

      {/* 2. and 3. Privacy policy and Terms and conditions */}
      {policies.map((policy, i) => {
        const items = policyItems(policy)
        return (
          <section key={policy.id} id={policy.id} className={`full-grid scroll-mt-24 px-4 py-[clamp(3rem,8vw,5rem)] s:px-[8vw] ${i % 2 ? "bg-surface" : "bg-white"}`}>
            <div className="col-[main]">
              <h2 className="headline40 mb-2 text-center">{policy.title}</h2>
              {policy.updatedAt && <p className="mb-8 text-center text-sm text-dark-grey">Last updated {formatDate(policy.updatedAt).split(",")[0]}</p>}
              {items.length ? <Accordion items={items} tone="light" /> : <p className="text-center text-dark-grey">Coming soon.</p>}
            </div>
          </section>
        )
      })}
    </main>
  )
}
