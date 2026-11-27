"use client"

import { useEffect, useState, type ReactNode } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ArrowDownUp, Check, Clock, Eye, MessageCircle, Search, ShoppingBag, Trash2 } from "lucide-react"
import { formatDate } from "@/lib/format"
import { formatPrice } from "@/lib/money"
import type { Order, OrderStatus } from "@/lib/shop-types"
import { cn } from "@/lib/utils"
import { AdminModal } from "./admin-modal"
import { adminRequest, ConfirmDelete, IconButton } from "./admin-ui"

type Tab = OrderStatus | "all"

const TABS: { id: Tab; label: string }[] = [
  { id: "new", label: "New" },
  { id: "pending", label: "Pending" },
  { id: "accepted", label: "Accepted" },
  { id: "all", label: "All" },
]

const STATUS_LABEL: Record<OrderStatus, string> = { new: "New", pending: "Pending", accepted: "Accepted" }

/** The next step for an order, if any: New → Pending → Accepted. */
const NEXT_STEP: Record<OrderStatus, { status: OrderStatus; label: string } | null> = {
  new: { status: "pending", label: "Move to Pending" },
  pending: { status: "accepted", label: "Accept order" },
  accepted: null,
}

/** New orders are checked for again this often (ms), so the list and counts keep up without reloading. */
const REFRESH_EVERY = 20_000

/**
 * Orders placed at checkout: tabs per status with counts, search by order ID or customer name, sort by
 * date, a table on wide screens and cards on phones. An order opens in a pop-up with the customer's details
 * and items, and moves New → Pending → Accepted, or is deleted.
 */
export function OrdersManager({ orders, stats }: { orders: Order[]; stats: { total: number; new: number; pending: number; accepted: number; value: number } }) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const tab = (TABS.some((t) => t.id === params.get("status")) ? params.get("status") : "new") as Tab
  const [query, setQuery] = useState("")
  const [newestFirst, setNewestFirst] = useState(true)
  const [openId, setOpenId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Order | null>(null)
  const [moved, setMoved] = useState<Record<string, OrderStatus>>({})
  const [removed, setRemoved] = useState<string[]>([])
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null)

  useEffect(() => {
    const timer = setInterval(() => router.refresh(), REFRESH_EVERY)
    return () => clearInterval(timer)
  }, [router])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 4000)
    return () => clearTimeout(timer)
  }, [notice])

  const list = orders.filter((o) => !removed.includes(o.id)).map((o) => (moved[o.id] ? { ...o, status: moved[o.id] } : o))
  const count = (id: Tab) => (id === "all" ? list.length : list.filter((o) => o.status === id).length)
  const q = query.trim().toLowerCase()
  const shown = list
    .filter((o) => tab === "all" || o.status === tab)
    .filter((o) => !q || o.id.toLowerCase().includes(q) || o.customer.name.toLowerCase().includes(q))
    .sort((a, b) => (newestFirst ? -1 : 1) * a.createdAt.localeCompare(b.createdAt))
  const open = list.find((o) => o.id === openId) ?? null

  const setTab = (id: Tab) => router.replace(`${pathname}?status=${id}`, { scroll: false })

  const move = async (order: Order, status: OrderStatus) => {
    setMoved((m) => ({ ...m, [order.id]: status }))
    try {
      await adminRequest(`/api/admin/orders/${encodeURIComponent(order.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      })
      setNotice({ tone: "ok", text: `${order.id} is now ${STATUS_LABEL[status].toLowerCase()}.` })
      router.refresh()
    } catch (err) {
      setMoved((m) => {
        const rest = { ...m }
        delete rest[order.id]
        return rest
      })
      setNotice({ tone: "error", text: err instanceof Error ? err.message : "Could not update the order." })
      router.refresh()
    }
  }

  const cards = [
    { label: "Total orders", value: String(stats.total), tab: "all" as Tab },
    { label: "New", value: String(stats.new), tab: "new" as Tab, highlight: stats.new > 0 },
    { label: "Pending", value: String(stats.pending), tab: "pending" as Tab },
    { label: "Accepted", value: String(stats.accepted), tab: "accepted" as Tab },
    { label: "Total order value", value: formatPrice(stats.value), tab: "all" as Tab },
  ]

  return (
    <>
      {/* Orders overview: counts and value from the database (refreshed with the list). */}
      <ul aria-label="Orders overview" className="mb-6 grid grid-cols-2 gap-3 m:grid-cols-3 l:grid-cols-5">
        {cards.map((card) => (
          <li key={card.label} className={cn(card.label === "Total order value" && "col-span-2 m:col-span-1")}>
            <button
              type="button"
              onClick={() => setTab(card.tab)}
              className={cn(
                "flex h-full w-full flex-col gap-1 rounded-2xl p-4 text-left ring-1 transition-shadow hover:shadow-[0_18px_40px_-22px_rgb(26_10_14/0.45)]",
                card.highlight ? "bg-ink text-blush ring-ink" : "bg-white ring-grey/40",
              )}
            >
              <span className={cn("text-[0.6875rem] font-bold tracking-[0.1em] uppercase", card.highlight ? "text-blush/70" : "text-dark-grey")}>{card.label}</span>
              <span className="font-[family-name:var(--font-display)] text-3xl leading-tight font-medium">{card.value}</span>
            </button>
          </li>
        ))}
      </ul>

      <div role="tablist" aria-label="Orders by status" className="mb-5 flex flex-wrap gap-2 border-b border-grey/40 pb-4">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn("btn btn-filled text-[0.6875rem] [--btn-height:2.25rem] [--padding:1rem]", tab === t.id ? "btn-dark" : "btn-light")}
          >
            {t.label}
            <span className="ms-1 opacity-70">{count(t.id)}</span>
          </button>
        ))}
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <label className="relative min-w-0 flex-1 s:max-w-sm">
          <span className="sr-only">Search orders</span>
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-dark-grey" strokeWidth={1.5} />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by order ID or name" className="field ps-10" />
        </label>
        <button type="button" onClick={() => setNewestFirst((n) => !n)} className="btn btn-filled btn-light gap-2 text-xs [&_svg]:size-4">
          <ArrowDownUp strokeWidth={1.5} />
          {newestFirst ? "Newest first" : "Oldest first"}
        </button>
      </div>

      {notice && (
        <p
          role="status"
          className={cn(
            "mb-5 rounded-lg px-3 py-2 text-sm",
            notice.tone === "ok" ? "bg-[#2f6b45]/10 text-[#24553a]" : "bg-[#a3242f]/10 text-[#7d1a23]",
          )}
        >
          {notice.text}
        </p>
      )}

      {shown.length === 0 ? (
        <div className="grid place-items-center rounded-2xl border-2 border-dashed border-grey/60 px-6 py-16 text-center text-sm text-dark-grey">
          <ShoppingBag className="mb-3 size-8 text-grey" strokeWidth={1.25} />
          {list.length === 0
            ? "No orders yet. Orders placed at checkout appear here."
            : q
              ? "No orders match your search."
              : `No ${tab === "all" ? "" : STATUS_LABEL[tab as OrderStatus].toLowerCase() + " "}orders.`}
        </div>
      ) : (
        <>
          {/* Wide screens: a table. */}
          <div className="hidden overflow-hidden rounded-2xl bg-white ring-1 ring-grey/40 l:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface text-[0.6875rem] tracking-[0.08em] text-dark-grey uppercase">
                <tr>
                  <th className="px-5 py-3 font-bold">Order ID</th>
                  <th className="px-5 py-3 font-bold">Customer</th>
                  <th className="px-5 py-3 font-bold">Contact</th>
                  <th className="px-5 py-3 font-bold">Date</th>
                  <th className="px-5 py-3 text-right font-bold">Total</th>
                  <th className="px-5 py-3 font-bold">Status</th>
                  <th className="px-5 py-3 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-grey/30">
                {shown.map((order) => (
                  <tr key={order.id} className="transition-colors hover:bg-surface/60">
                    <td className="px-5 py-3.5 font-bold whitespace-nowrap">{order.id}</td>
                    <td className="max-w-48 truncate px-5 py-3.5">{order.customer.name}</td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-dark-grey">{order.customer.phone}</td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-dark-grey">{formatDate(order.createdAt)}</td>
                    <td className="px-5 py-3.5 text-right font-bold whitespace-nowrap">{formatPrice(order.total)}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <Actions order={order} onView={() => setOpenId(order.id)} onMove={move} onDelete={() => setDeleting(order)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Phones and tablets: cards. */}
          <ul className="grid grid-cols-1 gap-4 s:grid-cols-2 l:hidden">
            {shown.map((order) => (
              <li key={order.id} className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-grey/40">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold">{order.id}</p>
                    <p className="text-xs text-dark-grey">{formatDate(order.createdAt)}</p>
                  </div>
                  <StatusBadge status={order.status} />
                </div>
                <div className="text-sm">
                  <p className="truncate font-medium">{order.customer.name}</p>
                  <p className="text-dark-grey">{order.customer.phone}</p>
                </div>
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-grey/30 pt-3">
                  <span className="font-[family-name:var(--font-display)] text-xl font-medium">{formatPrice(order.total)}</span>
                  <Actions order={order} onView={() => setOpenId(order.id)} onMove={move} onDelete={() => setDeleting(order)} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <OrderDetails
        order={open}
        onClose={() => setOpenId(null)}
        onMove={move}
        onDelete={(order) => {
          setOpenId(null)
          setDeleting(order)
        }}
      />

      <ConfirmDelete
        open={deleting !== null}
        onOpenChange={(next) => !next && setDeleting(null)}
        title={`Delete order ${deleting?.id ?? ""}?`}
        text="The order is removed from the order lists and counts. It goes to the Recycle bin, where you can restore it for 30 days."
        confirmLabel="Move to bin"
        busyLabel="Moving…"
        onConfirm={async () => {
          if (!deleting) return
          await adminRequest(`/api/admin/orders/${encodeURIComponent(deleting.id)}`, { method: "DELETE" })
          setRemoved((r) => [...r, deleting.id])
          setNotice({ tone: "ok", text: `Order ${deleting.id} was moved to the Recycle bin.` })
          router.refresh()
        }}
      />
    </>
  )
}

function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.6875rem] font-bold tracking-[0.06em] whitespace-nowrap uppercase",
        status === "new" && "bg-rose-gold text-ink",
        status === "pending" && "bg-bordeaux text-blush",
        status === "accepted" && "bg-[#2f6b45]/12 text-[#24553a] ring-1 ring-[#2f6b45]/30",
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  )
}

function Actions({ order, onView, onMove, onDelete }: { order: Order; onView: () => void; onMove: (order: Order, status: OrderStatus) => void; onDelete: () => void }) {
  const next = NEXT_STEP[order.status]
  return (
    <div className="flex justify-end gap-1.5">
      <IconButton label={`View order ${order.id}`} onClick={onView}>
        <Eye strokeWidth={1.5} />
      </IconButton>
      {next && (
        <IconButton label={`${next.label}: ${order.id}`} onClick={() => onMove(order, next.status)}>
          {next.status === "pending" ? <Clock strokeWidth={1.5} /> : <Check strokeWidth={1.5} />}
        </IconButton>
      )}
      <IconButton label={`Delete order ${order.id}`} danger onClick={onDelete}>
        <Trash2 strokeWidth={1.5} />
      </IconButton>
    </div>
  )
}

/** Digits only, for a wa.me link to the customer (free click-to-chat). */
const waNumber = (phone: string) => phone.replace(/\D/g, "")

function OrderDetails({
  order,
  onClose,
  onMove,
  onDelete,
}: {
  order: Order | null
  onClose: () => void
  onMove: (order: Order, status: OrderStatus) => void
  onDelete: (order: Order) => void
}) {
  const next = order ? NEXT_STEP[order.status] : null
  const count = order?.items.reduce((n, item) => n + item.quantity, 0) ?? 0

  return (
    <AdminModal
      open={order !== null}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
      size="lg"
      title={order ? `Order ${order.id}` : "Order"}
      description={order ? `Placed ${formatDate(order.createdAt)}${order.updatedAt !== order.createdAt ? ` · updated ${formatDate(order.updatedAt)}` : ""}` : undefined}
      footer={
        order && (
          <>
            <button
              type="button"
              onClick={() => onDelete(order)}
              className="btn btn-filled me-auto gap-2 text-xs text-white [--container:#a3242f] [&_svg]:size-4"
            >
              <Trash2 strokeWidth={1.5} />
              Delete
            </button>
            <button type="button" onClick={onClose} className="btn btn-filled btn-light text-xs">
              Close
            </button>
            {next && (
              <button type="button" onClick={() => onMove(order, next.status)} className="btn btn-filled btn-dark gap-2 text-xs [&_svg]:size-4">
                {next.status === "pending" ? <Clock strokeWidth={1.5} /> : <Check strokeWidth={2} />}
                {next.label}
              </button>
            )}
          </>
        )
      }
    >
      {order && (
        <div className="grid gap-6">
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={order.status} />
            <span className="text-xs text-dark-grey">
              {order.emailSent ? "Email notification sent" : "Email notification not sent (check the SMTP settings)"}
            </span>
          </div>

          <section className="grid gap-3 rounded-xl bg-surface p-4 ring-1 ring-grey/40 s:grid-cols-2">
            <Detail label="Name">{order.customer.name}</Detail>
            <Detail label="WhatsApp / contact">
              <span className="flex flex-wrap items-center gap-2">
                {order.customer.phone}
                {waNumber(order.customer.phone).length >= 8 && (
                  <a
                    href={`https://wa.me/${waNumber(order.customer.phone)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-accent hover:underline [&_svg]:size-3.5"
                  >
                    <MessageCircle strokeWidth={1.5} />
                    Chat
                  </a>
                )}
              </span>
            </Detail>
            <Detail label="Email">
              <a href={`mailto:${order.customer.email}`} className="break-all hover:underline">
                {order.customer.email}
              </a>
            </Detail>
            <Detail label="Delivery address">
              <span className="whitespace-pre-line">{order.customer.address}</span>
            </Detail>
            {order.customer.notes && (
              <div className="s:col-span-2">
                <Detail label="Notes">
                  <span className="whitespace-pre-line">{order.customer.notes}</span>
                </Detail>
              </div>
            )}
          </section>

          <section>
            <h3 className="mb-3 text-sm font-bold">
              {count} {count === 1 ? "item" : "items"}
            </h3>
            <ul className="divide-y divide-grey/30 overflow-hidden rounded-xl ring-1 ring-grey/40">
              {order.items.map((item) => (
                <li key={`${item.slug}-${item.colour}`} className="flex items-center gap-4 bg-white p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.image} alt="" className="product-photo size-16 shrink-0 rounded-lg bg-surface object-contain p-1.5" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{item.name}</p>
                    {item.colourName && <p className="text-xs text-dark-grey">{item.colourName}</p>}
                    <p className="text-xs text-dark-grey">
                      {item.quantity} × {formatPrice(item.unitPrice)}
                    </p>
                  </div>
                  <span className="shrink-0 font-bold">{formatPrice(item.subtotal)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-baseline justify-between border-t border-grey/40 pt-3">
              <span className="text-sm font-bold tracking-[0.08em] uppercase">Total</span>
              <span className="font-[family-name:var(--font-display)] text-2xl font-medium">{formatPrice(order.total)}</span>
            </div>
          </section>
        </div>
      )}
    </AdminModal>
  )
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[0.6875rem] font-bold tracking-[0.08em] text-dark-grey uppercase">{label}</p>
      <div className="mt-0.5 text-sm">{children}</div>
    </div>
  )
}
