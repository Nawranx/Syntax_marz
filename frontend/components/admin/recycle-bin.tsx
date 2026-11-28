"use client"

import { useEffect, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { Film, FolderOpen, HelpCircle, Lock, Mail, MailCheck, RotateCcw, ShoppingBag, Trash2, Watch } from "lucide-react"
import { formatDate } from "@/lib/format"
import type { BinItem, BinKind } from "@/lib/shop-types"
import { cn } from "@/lib/utils"
import { AdminModal } from "./admin-modal"
import { ErrorNote } from "./admin-ui"

type Filter = "all" | "product" | "order" | "message" | "faq" | "collection" | "video"
type Action = "restore" | "delete"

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

/** POST JSON; returns the body, or the error message and field errors. */
async function post<T>(url: string, body: unknown): Promise<{ data?: T; message?: string }> {
  try {
    const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    const data = await response.json().catch(() => ({}))
    return response.ok ? { data } : { message: data.errors?.code || data.error || "Something went wrong." }
  } catch {
    return { message: "Could not reach the server. Check your connection and try again." }
  }
}

/**
 * Recycle bin: everything deleted in the admin waits here for `days` days. Admins select items (one, several
 * or all) and restore them or delete them for good; both are confirmed with a code sent to their email.
 * Staff can only look.
 */
export function RecycleBin({ items, days, canManage }: { items: BinItem[]; days: number; canManage: boolean }) {
  const router = useRouter()
  const [filter, setFilter] = useState<Filter>("all")
  const [selected, setSelected] = useState<string[]>([])
  const [pending, setPending] = useState<{ action: Action; keys: string[] } | null>(null)
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null)
  // "Days left" is relative to when the page loaded (stable between server and browser renders).
  const [now] = useState(() => Date.now())

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 6000)
    return () => clearTimeout(timer)
  }, [notice])

  const shown = items.filter((item) => filter === "all" || group(item) === filter)
  const chosen = selected.filter((key) => items.some((i) => i.key === key))
  const allShownSelected = shown.length > 0 && shown.every((i) => chosen.includes(i.key))
  const daysLeft = (item: BinItem) => Math.max(0, Math.ceil(days - (now - Date.parse(item.deletedAt)) / 86_400_000))
  const toggle = (key: string) => setSelected((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]))
  const toggleAllShown = () =>
    setSelected((list) => (allShownSelected ? list.filter((k) => !shown.some((i) => i.key === k)) : [...new Set([...list, ...shown.map((i) => i.key)])]))

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-dark-grey">
          Deleted items stay here for {days} days, then they are deleted for good.{" "}
          {canManage ? "Restoring or deleting for good is confirmed with a code sent to your email." : "Only an admin can restore items or delete them for good."}
        </p>
        {canManage && items.length > 0 && (
          <button
            type="button"
            onClick={() => setPending({ action: "delete", keys: items.map((i) => i.key) })}
            className="btn btn-filled gap-2 text-xs text-white [--container:#a3242f] [&_svg]:size-4"
          >
            <Trash2 strokeWidth={1.5} />
            Empty bin ({items.length})
          </button>
        )}
      </div>

      <div role="tablist" aria-label="Filter the recycle bin" className="mb-4 flex flex-wrap gap-2 border-b border-grey/40 pb-4">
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

      {canManage && shown.length > 0 && (
        <div className="sticky top-2 z-20 mb-4 flex flex-wrap items-center gap-3 rounded-xl bg-white px-4 py-2.5 ring-1 ring-grey/40">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-bold">
            <input type="checkbox" checked={allShownSelected} onChange={toggleAllShown} className="size-4 accent-[#4A1624]" />
            Select all ({shown.length})
          </label>
          <span className="text-sm text-dark-grey">{chosen.length ? `${chosen.length} selected` : "Tick items to select them"}</span>
          {chosen.length > 0 && (
            <div className="ms-auto flex flex-wrap gap-2">
              <button type="button" onClick={() => setSelected([])} className="px-2 text-xs font-bold text-accent hover:underline">
                Clear
              </button>
              <button
                type="button"
                onClick={() => setPending({ action: "restore", keys: chosen })}
                className="btn btn-filled btn-dark gap-1.5 text-xs [--btn-height:2.25rem] [&_svg]:size-4"
              >
                <RotateCcw strokeWidth={1.75} />
                Restore ({chosen.length})
              </button>
              <button
                type="button"
                onClick={() => setPending({ action: "delete", keys: chosen })}
                className="btn btn-filled gap-1.5 text-xs text-white [--btn-height:2.25rem] [--container:#a3242f] [&_svg]:size-4"
              >
                <Trash2 strokeWidth={1.75} />
                Delete forever ({chosen.length})
              </button>
            </div>
          )}
        </div>
      )}

      {notice && (
        <p role="status" className={cn("mb-5 rounded-lg px-3 py-2 text-sm", notice.tone === "ok" ? "bg-[#2f6b45]/10 text-[#24553a]" : "bg-[#a3242f]/10 text-[#7d1a23]")}>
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
            const isChosen = chosen.includes(item.key)
            return (
              <li key={item.key} className={cn("flex flex-col overflow-hidden rounded-2xl bg-white ring-1", isChosen ? "ring-2 ring-bordeaux" : "ring-grey/40")}>
                <div className="relative">
                  <Preview item={item} icon={<Icon className="size-8" strokeWidth={1.25} />} />
                  {canManage && (
                    <label className="absolute end-3 top-3 grid size-8 cursor-pointer place-items-center rounded-full bg-white/90 shadow-sm ring-1 ring-grey/50" title={`Select ${item.label}`}>
                      <input type="checkbox" checked={isChosen} onChange={() => toggle(item.key)} aria-label={`Select ${item.label}`} className="size-4 accent-[#4A1624]" />
                    </label>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-1 border-t border-grey/30 p-4">
                  <span className="text-[0.6875rem] font-bold tracking-[0.1em] text-kicker uppercase">{label}</span>
                  <span className="line-clamp-2 font-bold">{item.label}</span>
                  <span className="line-clamp-2 text-xs text-dark-grey">{item.details}</span>
                  <span className="mt-1 text-xs text-dark-grey">
                    Deleted {formatDate(item.deletedAt)} ·{" "}
                    <span className={cn(left <= 3 && "font-bold text-[#7d1a23]")}>{left === 1 ? "1 day left" : `${left} days left`}</span>
                  </span>
                  {canManage ? (
                    <div className="mt-auto flex gap-2 border-t border-grey/30 pt-3">
                      <button
                        type="button"
                        onClick={() => setPending({ action: "restore", keys: [item.key] })}
                        className="btn btn-filled btn-dark flex-1 gap-1.5 text-[0.6875rem] [--btn-height:2.25rem] [--padding:0.75rem] [&_svg]:size-3.5"
                      >
                        <RotateCcw strokeWidth={1.75} />
                        Restore
                      </button>
                      <button
                        type="button"
                        onClick={() => setPending({ action: "delete", keys: [item.key] })}
                        className="btn btn-filled btn-light gap-1.5 text-[0.6875rem] text-[#8f1f2a] [--btn-height:2.25rem] [--padding:0.75rem] [&_svg]:size-3.5"
                      >
                        <Trash2 strokeWidth={1.75} />
                        Delete forever
                      </button>
                    </div>
                  ) : (
                    <p className="mt-auto flex items-center gap-1.5 border-t border-grey/30 pt-3 text-xs text-dark-grey [&_svg]:size-3.5">
                      <Lock strokeWidth={1.75} />
                      An admin can restore this
                    </p>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <ConfirmWithCode
        pending={pending}
        items={items}
        onClose={() => setPending(null)}
        onDone={(action, done, failed) => {
          setSelected([])
          const verb = action === "restore" ? "restored" : "deleted for good"
          setNotice(
            failed.length
              ? { tone: "error", text: `${done} ${verb}. ${failed.length} could not be: ${failed.map((f) => f.error).join(" ")}` }
              : { tone: "ok", text: `${done} ${done === 1 ? "item" : "items"} ${verb}.` },
          )
          router.refresh()
        }}
      />
    </>
  )
}

/**
 * Restoring or deleting for good: (1) confirm what will happen, with "Yes, I'm sure"; (2) a 6-digit code goes
 * to your email; (3) enter it and the action runs.
 */
function ConfirmWithCode({
  pending,
  items,
  onClose,
  onDone,
}: {
  pending: { action: Action; keys: string[] } | null
  items: BinItem[]
  onClose: () => void
  onDone: (action: Action, done: number, failed: { key: string; error: string }[]) => void
}) {
  const [step, setStep] = useState<"confirm" | "code">("confirm")
  const [sure, setSure] = useState(false)
  const [code, setCode] = useState("")
  const [email, setEmail] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [openedFor, setOpenedFor] = useState<typeof pending>(null)
  if (pending !== openedFor) {
    setOpenedFor(pending)
    setStep("confirm")
    setSure(false)
    setCode("")
    setError("")
  }
  if (!pending) return null

  const restoring = pending.action === "restore"
  const count = pending.keys.length
  const names = items.filter((i) => pending.keys.includes(i.key)).map((i) => i.label)
  const what = `${count} ${count === 1 ? "item" : "items"}`

  const sendCode = async () => {
    setBusy(true)
    setError("")
    const { data, message } = await post<{ email: string }>("/api/admin/trash/code", { action: pending.action, keys: pending.keys })
    setBusy(false)
    if (!data) return setError(message ?? "")
    setEmail(data.email)
    setStep("code")
  }

  const confirm = async () => {
    if (code.replace(/\D/g, "").length !== 6) return setError("Enter the 6-digit code from the email.")
    setBusy(true)
    setError("")
    const { data, message } = await post<{ done: number; failed: { key: string; error: string }[] }>("/api/admin/trash/bulk", {
      action: pending.action,
      keys: pending.keys,
      code,
    })
    setBusy(false)
    if (!data) return setError(message ?? "")
    onDone(pending.action, data.done, data.failed)
    onClose()
  }

  const footer: ReactNode =
    step === "confirm" ? (
      <>
        <button type="button" onClick={onClose} className="btn btn-filled btn-light text-xs">
          Cancel
        </button>
        <button
          type="button"
          disabled={busy || !sure}
          onClick={sendCode}
          className={cn("btn btn-filled gap-2 text-xs disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:size-4", restoring ? "btn-dark" : "text-white [--container:#a3242f]")}
        >
          <MailCheck strokeWidth={1.75} />
          {busy ? "Sending code…" : "Send code to my email"}
        </button>
      </>
    ) : (
      <>
        <button type="button" onClick={onClose} className="btn btn-filled btn-light text-xs">
          Cancel
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={confirm}
          className={cn("btn btn-filled gap-2 text-xs disabled:opacity-60 [&_svg]:size-4", restoring ? "btn-dark" : "text-white [--container:#a3242f]")}
        >
          {restoring ? <RotateCcw strokeWidth={1.75} /> : <Trash2 strokeWidth={1.75} />}
          {busy ? (restoring ? "Restoring…" : "Deleting…") : restoring ? `Restore ${what}` : `Delete ${what} forever`}
        </button>
      </>
    )

  return (
    <AdminModal
      open
      onOpenChange={(open) => !open && !busy && onClose()}
      title={restoring ? `Restore ${what}?` : `Delete ${what} forever?`}
      description={step === "confirm" ? "For safety, we'll email you a code to confirm." : undefined}
      footer={footer}
    >
      {step === "confirm" ? (
        <div className="grid gap-4 text-sm text-dark-grey">
          <p>
            {restoring ? "These go back to where they were: " : "These are removed for good, with their photos and videos. This cannot be undone: "}
            <strong className="text-light-black">{names.slice(0, 8).join(", ")}{names.length > 8 ? ` and ${names.length - 8} more` : ""}</strong>.
          </p>
          <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-[#fafafa] px-4 py-3 font-bold text-light-black ring-1 ring-grey/40">
            <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} className="size-4 accent-[#a3242f]" />
            Yes, I&apos;m sure
          </label>
          <ErrorNote>{error}</ErrorNote>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            confirm()
          }}
          className="grid gap-4 text-sm text-dark-grey"
        >
          <p>
            We sent a 6-digit code to <strong className="text-light-black">{email}</strong>. Enter it to {restoring ? "restore" : "delete"} {what}.
          </p>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            aria-label="Code from the email"
            placeholder="••••••"
            className="field text-center font-mono text-2xl tracking-[0.5em] text-light-black"
          />
          <ErrorNote>{error}</ErrorNote>
          <button type="button" disabled={busy} onClick={sendCode} className="justify-self-start text-xs font-bold text-accent hover:underline disabled:opacity-50">
            Send a new code
          </button>
          <button type="submit" hidden />
        </form>
      )}
    </AdminModal>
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
