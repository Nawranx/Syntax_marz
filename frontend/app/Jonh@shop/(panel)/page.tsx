import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Banknote, Film, FolderOpen, Mail, Plus, ShoppingBag, Star, Watch } from "lucide-react"
import { LiveRefresh } from "@/components/admin/live-refresh"
import { type Analytics, OverviewCharts } from "@/components/admin/overview-charts"
import { adminHref } from "@/lib/admin-path"
import { adminFetch } from "@/lib/backend"
import { getFreshCatalog, getFreshCatalogData } from "@/lib/catalog"
import { formatDate } from "@/lib/format"
import { featuredWatches, watchesIn } from "@/lib/catalog-shared"
import { formatPrice } from "@/lib/money"
import { localPath } from "@/lib/site"
import type { Message, Order } from "@/lib/shop-types"
import { videoInfoFrom } from "@/lib/videos"
import { watchPath } from "@/lib/watches"

export const metadata: Metadata = { title: "Overview" }

type Overview = {
  stats: { total: number; new: number; pending: number; accepted: number; value: number }
  orders: Order[]
  messages: Message[]
  messageCount: number
  unread: number
}

/** Admin overview: quick actions, counters, the chart report, latest orders and messages, featured watches. */
export default async function AdminOverviewPage() {
  const [catalog, data, overview, analytics] = await Promise.all([
    getFreshCatalog(),
    getFreshCatalogData(),
    adminFetch<Overview>("/api/admin/overview"),
    adminFetch<Analytics>("/api/admin/analytics"),
  ])
  const { stats: orderTotals, orders, messages, messageCount, unread } = overview
  const hero = data.hero
  const featured = featuredWatches(catalog)
  const videos = catalog.watches.filter((w) => videoInfoFrom(data, w.slug).video).length
  const added = catalog.watches.filter((w) => w.custom).length
  const priced = catalog.watches.filter((w) => w.price).length

  const stats = [
    { label: "New orders", value: orderTotals.new, note: `${orderTotals.pending} pending · ${orderTotals.accepted} accepted`, href: `${adminHref("orders")}?status=new`, icon: ShoppingBag, highlight: orderTotals.new > 0 },
    { label: "Order value", value: formatPrice(orderTotals.value), note: `${orderTotals.total} orders in total`, href: `${adminHref("orders")}?status=all`, icon: Banknote },
    { label: "Products", value: catalog.watches.length, note: `${priced} priced${added ? ` · ${added} added here` : ""}`, href: adminHref("products"), icon: Watch },
    { label: "Collections", value: catalog.collections.length, note: catalog.collections.map((c) => c.label).join(", "), href: adminHref("products"), icon: FolderOpen },
    { label: "Featured", value: featured.length, note: "On the home page and menu", href: adminHref("products"), icon: Star },
    { label: "Videos", value: videos + (hero ? 1 : 0), note: hero ? "Hero video live" : "No hero video yet", href: adminHref("media"), icon: Film },
    { label: "Unread messages", value: unread, note: `${messageCount} in total`, href: adminHref("messages"), icon: Mail, highlight: unread > 0 },
  ]

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap gap-2">
        <Link href={`${adminHref("products")}?new=1`} className="btn btn-filled btn-dark gap-2 text-xs [&_svg]:size-4">
          <Plus strokeWidth={2} />
          Add product
        </Link>
        <Link href={adminHref("media")} className="btn btn-filled btn-light gap-2 text-xs [&_svg]:size-4">
          <Film strokeWidth={1.5} />
          Manage media
        </Link>
      </div>

      {/* At a glance: compact counters (each opens its page) */}
      <ul className="grid grid-cols-2 gap-3 s:grid-cols-3 l:grid-cols-4 xl:grid-cols-7">
        {stats.map(({ label, value, note, href, icon: Icon, highlight }) => (
          <li key={label}>
            <Link
              href={href}
              title={note}
              className={`group flex h-full items-center gap-3 rounded-2xl p-3.5 ring-1 transition-shadow hover:shadow-[0_18px_40px_-22px_rgb(26_10_14/0.45)] ${highlight ? "bg-ink text-blush ring-ink" : "bg-white ring-grey/40"}`}
            >
              <span className={`grid size-9 shrink-0 place-items-center rounded-full [&_svg]:size-[1.1rem] ${highlight ? "bg-rose-gold text-ink" : "bg-another-light-grey text-bordeaux"}`}>
                <Icon strokeWidth={1.5} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xl leading-none font-semibold tabular-nums">{value}</span>
                <span className={`mt-1 block truncate text-xs ${highlight ? "text-blush/80" : "text-dark-grey"}`}>{label}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {/* Report: charts from the database, refreshed live */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-[family-name:var(--font-display)] text-[1.65rem] font-medium">Shop report</h2>
          <LiveRefresh />
        </div>
        <OverviewCharts data={analytics} ordersHref={`${adminHref("orders")}?status=all`} productsHref={adminHref("products")} />
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="font-[family-name:var(--font-display)] text-[1.65rem] font-medium">Latest orders</h2>
          <Link href={adminHref("orders")} className="inline-flex items-center gap-1 text-sm font-bold text-accent hover:underline [&_svg]:size-4">
            All orders <ArrowRight strokeWidth={1.5} />
          </Link>
        </div>
        {orders.length === 0 ? (
          <p className="rounded-2xl bg-white p-6 text-sm text-dark-grey ring-1 ring-grey/40">No orders yet. They appear here when a customer checks out their cart.</p>
        ) : (
          <ul className="divide-y divide-grey/30 overflow-hidden rounded-2xl bg-white ring-1 ring-grey/40">
            {orders.slice(0, 5).map((o) => (
              <li key={o.id}>
                <Link href={`${adminHref("orders")}?status=${o.status}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4 transition-colors hover:bg-surface">
                  <span className={`size-2 shrink-0 rounded-full ${o.status === "new" ? "bg-rose-gold" : o.status === "pending" ? "bg-bordeaux" : "bg-[#2f6b45]"}`} />
                  <span className="text-sm font-bold">{o.id}</span>
                  <span className="min-w-0 flex-1 truncate text-sm">{o.customer.name}</span>
                  <span className="text-xs text-dark-grey capitalize">{o.status}</span>
                  <span className="text-xs text-dark-grey">{formatDate(o.createdAt)}</span>
                  <span className="text-sm font-bold">{formatPrice(o.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-8 l:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="font-[family-name:var(--font-display)] text-[1.65rem] font-medium">Latest messages</h2>
            <Link href={adminHref("messages")} className="inline-flex items-center gap-1 text-sm font-bold text-accent hover:underline [&_svg]:size-4">
              All messages <ArrowRight strokeWidth={1.5} />
            </Link>
          </div>
          {messages.length === 0 ? (
            <p className="rounded-2xl bg-white p-6 text-sm text-dark-grey ring-1 ring-grey/40">No messages yet. They appear here when someone uses the Get in touch page.</p>
          ) : (
            <ul className="divide-y divide-grey/30 overflow-hidden rounded-2xl bg-white ring-1 ring-grey/40">
              {messages.map((m) => (
                <li key={m.id}>
                  <Link href={adminHref("messages")} className="flex gap-3 px-5 py-4 transition-colors hover:bg-surface">
                    <span className={`mt-1.5 size-2 shrink-0 rounded-full ${m.read ? "bg-transparent" : "bg-rose-gold"}`} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className={`truncate text-sm ${m.read ? "font-medium" : "font-bold"}`}>{m.name}</span>
                        <span className="shrink-0 text-xs text-dark-grey">{formatDate(m.createdAt)}</span>
                      </span>
                      <span className="line-clamp-1 text-sm text-dark-grey">{m.message}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="font-[family-name:var(--font-display)] text-[1.65rem] font-medium">Featured</h2>
            <Link href={adminHref("products")} className="inline-flex items-center gap-1 text-sm font-bold text-accent hover:underline [&_svg]:size-4">
              Products <ArrowRight strokeWidth={1.5} />
            </Link>
          </div>
          <ul className="grid grid-cols-2 gap-3 s:grid-cols-3">
            {featured.map((w) => (
              <li key={w.slug}>
                <a href={localPath(watchPath(w.slug))} target="_blank" className="block overflow-hidden rounded-xl bg-white ring-1 ring-grey/40 transition-shadow hover:shadow-md">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={w.image} alt="" className="product-photo aspect-square w-full bg-surface object-contain p-3" />
                  <span className="block truncate px-3 py-2 text-xs font-bold">{w.name}</span>
                </a>
              </li>
            ))}
            {featured.length === 0 && <li className="col-span-full text-sm text-dark-grey">Nothing featured: turn on “Featured” for a product.</li>}
          </ul>
          <p className="mt-4 text-xs text-dark-grey">
            {catalog.collections.map((c) => `${c.label} ${watchesIn(catalog, c.id).length}`).join(" · ")}
          </p>
        </section>
      </div>
    </div>
  )
}
