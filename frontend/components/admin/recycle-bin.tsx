"use client"

import { useEffect, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { Film, FolderOpen, HelpCircle, Lock, Mail, RotateCcw, ShoppingBag, Trash2, Watch } from "lucide-react"
import { formatDate } from "@/lib/format"
import type { BinItem, BinKind } from "@/lib/shop-types"
import { cn } from "@/lib/utils"
import { adminRequest, ConfirmDelete } from "./admin-ui"

type Filter = "all" | "product" | "order" | "message" | "faq" | "collection" | "video"

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "product", label: "Products" },
  { id: "order", label: "Orders" },
  { id: "message", label: "Messages" },
  { id: "faq", label: "FAQ" },
  { id: "collection", label: "Collections" },
  { id: "video", label: "Videos" },
]

const KIND: Record<BinKind, { label: string; icon: typeof Watch }> = {
  product: { label: "Product", icon: Watch },
  order: { label: "Order", icon: ShoppingBag },
  message: { label: "Message", icon: Mail },
  faq: { label: "FAQ", icon: HelpCircle },
  collection: { label: "Collection", icon: FolderOpen },
  "hero-video": { label: "Hero video", icon: Film },
  "product-video": { label: "Product video", icon: Film },
}

const group = (item: BinItem): Filter => (item.kind === "hero-video" || item.kind === "product-video" ? "video" : item.kind)

/**
 * Recycle bin: everything deleted in the admin (products, orders, messages, FAQs, collections and uploaded
 * videos) waits here for `days` days. Admins can restore each item or delete it for good; staff can only look.
 */
export function RecycleBin({ items, days, canManage }: { items: BinItem[]; days: number; canManage: boolean }) {
  const router = useRouter()
  const [filter, setFilter] = useState<Filter>("all")
  const [busy, setBusy] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<BinItem | null>(null)
  const [emptying, setEmptying] = useState(false)
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null)
  // Shown "days left" is relative to when the page loaded (stable between server and browser renders).
  const [now] = useState(() => Date.now())

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 5000)
    return () => clearTimeout(timer)
  }, [notice])

  const shown = items.filter((item) => filter === "all" || group(item) === filter)
  const daysLeft = (item: BinItem) => Math.max(0, Math.ceil(days - (now - Date.parse(item.deletedAt)) / 86_400_000))

  const restore = async (item: BinItem) => {
    setBusy(item.key)
    try {
      await adminRequest(`/api/admin/trash/${encodeURIComponent(item.key)}`, { method: "POST" })
      setNotice({ tone: "ok", text: `${item.label} was restored.` })
      router.refresh()
    } catch (err) {
      setNotice({ tone: "error", text: err instanceof Error ? err.message : "Could not restore it." })
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-dark-grey">
          Deleted items stay here for {days} days, then they are deleted for good.{" "}
          {canManage ? "Restore puts an item back where it was." : "Only an admin can restore items or delete them for good."}
        </p>
        {canManage && items.length > 0 && (
          <button
            type="button"
            onClick={() => setEmptying(true)}
            className="btn btn-filled gap-2 text-xs text-white [--container:#a3242f] [&_svg]:size-4"
          >
            <Trash2 strokeWidth={1.5} />
            Empty bin
          </button>
        )}
      </div>

      <div role="tablist" aria-label="Filter the recycle bin" className="mb-6 flex flex-wrap gap-2 border-b border-grey/40 pb-4">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={cn("btn btn-filled text-[0.6875rem] [--btn-height:2.25rem] [--padding:1rem]", filter === f.id ? "btn-dark" : "btn-light")}
          >
            {f.label}
            <span className="ms-1 opacity-70">{f.id === "all" ? items.length : items.filter((i) => group(i) === f.id).length}</span>
          </button>
        ))}
      </div>

      {notice && (
        <p
          role="status"
          className={cn("mb-5 rounded-lg px-3 py-2 text-sm", notice.tone === "ok" ? "bg-[#2f6b45]/10 text-[#24553a]" : "bg-[#a3242f]/10 text-[#7d1a23]")}
        >
          {notice.text}
        </p>
      )}

      {shown.length === 0 ? (
        <div className="grid place-items-center rounded-2xl border-2 border-dashed border-grey/60 px-6 py-16 text-center text-sm text-dark-grey">
          <Trash2 className="mb-3 size-8 text-grey" strokeWidth={1.25} />
          {items.length === 0 ? "The recycle bin is empty." : "Nothing of this kind in the recycle bin."}
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 s:grid-cols-2 l:grid-cols-3 xl:grid-cols-4">
          {shown.map((item) => {
            const { label, icon: Icon } = KIND[item.kind]
            const left = daysLeft(item)
            return (
              <li key={item.key} className="flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-grey/40">
                <Preview item={item} icon={<Icon className="size-8" strokeWidth={1.25} />} />
                <div className="flex flex-1 flex-col gap-1 border-t border-grey/30 p-4">
                  <span className="text-[0.6875rem] font-bold tracking-[0.1em] text-kicker uppercase">{label}</span>
                  <span className="line-clamp-2 font-bold">{item.label}</span>
                  <span className="line-clamp-2 text-xs text-dark-grey">{item.details}</span>
                  <span className="mt-1 text-xs text-dark-grey">
                    Deleted {formatDate(item.deletedAt)} ·{" "}
                    <span className={cn(left <= 3 && "font-bold text-[#7d1a23]")}>{left === 1 ? "1 day left" : `${left} days left`}</span>
                  </span>
                  {!canManage ? (
                    <p className="mt-auto flex items-center gap-1.5 border-t border-grey/30 pt-3 text-xs text-dark-grey [&_svg]:size-3.5">
                      <Lock strokeWidth={1.75} />
                      An admin can restore this
                    </p>
                  ) : (
                  <div className="mt-auto flex gap-2 border-t border-grey/30 pt-3">
                    <button
                      type="button"
                      disabled={busy === item.key}
                      onClick={() => restore(item)}
                      className="btn btn-filled btn-dark flex-1 gap-1.5 text-[0.6875rem] [--btn-height:2.25rem] [--padding:0.75rem] disabled:opacity-60 [&_svg]:size-3.5"
                    >
                      <RotateCcw strokeWidth={1.75} />
                      {busy === item.key ? "Restoring…" : "Restore"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(item)}
                      className="btn btn-filled btn-light gap-1.5 text-[0.6875rem] text-[#8f1f2a] [--btn-height:2.25rem] [--padding:0.75rem] [&_svg]:size-3.5"
                    >
                      <Trash2 strokeWidth={1.75} />
                      Delete forever
                    </button>
                  </div>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <ConfirmDelete
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.label ?? "this item"} forever?`}
        text="It is removed for good, with its photos or video files. This cannot be undone."
        confirmLabel="Delete forever"
        onConfirm={async () => {
          if (!deleting) return
          await adminRequest(`/api/admin/trash/${encodeURIComponent(deleting.key)}`, { method: "DELETE" })
          setNotice({ tone: "ok", text: `${deleting.label} was deleted for good.` })
          router.refresh()
        }}
      />

      <ConfirmDelete
        open={emptying}
        onOpenChange={setEmptying}
        title="Empty the recycle bin?"
        text={`All ${items.length} ${items.length === 1 ? "item is" : "items are"} deleted for good, with their files. This cannot be undone.`}
        confirmLabel="Empty bin"
        busyLabel="Emptying…"
        onConfirm={async () => {
          await adminRequest("/api/admin/trash", { method: "DELETE" })
          setNotice({ tone: "ok", text: "The recycle bin was emptied." })
          router.refresh()
        }}
      />
    </>
  )
}

function Preview({ item, icon }: { item: BinItem; icon: ReactNode }) {
  return (
    <div className="relative grid aspect-[16/10] place-items-center bg-surface text-grey">
      {item.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.image} alt="" loading="lazy" className="product-photo size-full object-contain p-4 opacity-80 grayscale-[35%]" />
      ) : item.video ? (
        <video src={item.video} muted playsInline preload="metadata" className="size-full object-cover opacity-80" />
      ) : (
        icon
      )}
    </div>
  )
}
