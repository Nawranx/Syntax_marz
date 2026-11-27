"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Eye, Pencil, Plus, Tag, Trash2, X } from "lucide-react"
import { type Collection, watchesIn } from "@/lib/catalog-shared"
import { CURRENCY, formatPrice } from "@/lib/money"
import { localPath } from "@/lib/site"
import { cn } from "@/lib/utils"
import { type Watch, watchPath } from "@/lib/watches"
import { AdminModal } from "./admin-modal"
import { adminRequest, Badge, ConfirmDelete, ErrorNote, IconButton, Switch } from "./admin-ui"
import { ProductFormModal } from "./product-form-modal"

/**
 * Products: filter by collection, add a product (in a pop-up), feature any product on the home page, and
 * edit or delete the products added here. Built-in products come from the photo library and stay read-only.
 */
export function ProductsManager({ watches, collections }: { watches: Watch[]; collections: Collection[] }) {
  const router = useRouter()
  const params = useSearchParams()
  const [filter, setFilter] = useState("all")
  const [adding, setAdding] = useState(params.get("new") === "1")
  const [editing, setEditing] = useState<Watch | null>(null)
  const [deleting, setDeleting] = useState<Watch | null>(null)
  const [removingCollection, setRemovingCollection] = useState<Collection | null>(null)
  const [featured, setFeatured] = useState<Record<string, boolean>>({})
  const [pricing, setPricing] = useState<Watch | null>(null)

  const catalog = { collections, watches }
  const shown = filter === "all" ? watches : watchesIn(catalog, filter)
  const isFeatured = (w: Watch) => featured[w.slug] ?? w.featured

  const toggleFeatured = async (watch: Watch, on: boolean) => {
    setFeatured((f) => ({ ...f, [watch.slug]: on }))
    try {
      await adminRequest("/api/admin/featured", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: watch.slug, featured: on }),
      })
      router.refresh()
    } catch {
      setFeatured((f) => ({ ...f, [watch.slug]: !on }))
    }
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-dark-grey">
          {watches.length} products in {collections.length} collections · {watches.filter(isFeatured).length} featured
        </p>
        <button type="button" onClick={() => setAdding(true)} className="btn btn-filled btn-dark gap-2 text-xs [&_svg]:size-4">
          <Plus strokeWidth={2} />
          Add product
        </button>
      </div>

      <div role="tablist" aria-label="Filter by collection" className="mb-6 flex flex-wrap gap-2 border-b border-grey/40 pb-4">
        {[{ id: "all", label: "All", custom: false } as Collection, ...collections].map((c) => {
          const count = c.id === "all" ? watches.length : watchesIn(catalog, c.id).length
          return (
            <span key={c.id} className="relative inline-flex">
              <button
                type="button"
                role="tab"
                aria-selected={filter === c.id}
                onClick={() => setFilter(c.id)}
                className={cn("btn btn-filled text-[0.6875rem] [--btn-height:2.25rem] [--padding:1rem]", filter === c.id ? "btn-dark" : "btn-light", c.custom && count === 0 && "pe-9")}
              >
                {c.label}
                <span className="ms-1 opacity-70">{count}</span>
              </button>
              {c.custom && count === 0 && (
                <button
                  type="button"
                  aria-label={`Delete the empty ${c.label} collection`}
                  title="Delete this empty collection"
                  onClick={() => setRemovingCollection(c)}
                  className="absolute end-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-dark-grey hover:bg-[#a3242f] hover:text-white [&_svg]:size-3.5"
                >
                  <X strokeWidth={2} />
                </button>
              )}
            </span>
          )
        })}
      </div>

      {shown.length === 0 ? (
        <div className="grid place-items-center rounded-2xl border-2 border-dashed border-grey/60 px-6 py-16 text-center">
          <p className="mb-4 text-sm text-dark-grey">No products in this collection yet.</p>
          <button type="button" onClick={() => setAdding(true)} className="btn btn-filled btn-dark gap-2 text-xs [&_svg]:size-4">
            <Plus strokeWidth={2} />
            Add the first product
          </button>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 xs:grid-cols-2 m:grid-cols-3 l:grid-cols-4 xl:grid-cols-5">
          {shown.map((watch) => (
            <li key={watch.slug} className="flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-grey/40 transition-shadow hover:shadow-[0_18px_40px_-22px_rgb(26_10_14/0.45)]">
              <div className="relative aspect-square bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={watch.image} alt="" loading="lazy" className="product-photo size-full object-contain p-5" />
                <div className="absolute start-3 top-3 flex gap-1.5">
                  {watch.custom ? <Badge tone="accent">Added</Badge> : <Badge>Built-in</Badge>}
                  {isFeatured(watch) && <Badge tone="gold">Featured</Badge>}
                </div>
              </div>
              <div className="flex flex-1 flex-col gap-1 border-t border-grey/30 p-4">
                <span className="text-[0.6875rem] font-bold tracking-[0.1em] text-kicker uppercase">{watch.kicker}</span>
                <span className="font-[family-name:var(--font-display)] text-xl leading-tight font-medium">{watch.name}</span>
                <span className="line-clamp-2 text-xs text-dark-grey">{watch.tagline}</span>
                <span className="mt-1 flex items-center justify-between gap-2 text-xs text-dark-grey">
                  <span>
                    {watch.images.length} {watch.images.length === 1 ? "photo" : "photos"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPricing(watch)}
                    title={`Set the price of ${watch.name}`}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-bold ring-1 transition-colors [&_svg]:size-3.5",
                      watch.price ? "text-bordeaux ring-bordeaux/30 hover:bg-bordeaux hover:text-blush" : "text-dark-grey ring-grey/50 hover:bg-rose-gold hover:text-ink",
                    )}
                  >
                    <Tag strokeWidth={1.5} />
                    {watch.price ? formatPrice(watch.price) : "Set price"}
                  </button>
                </span>
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-grey/30 pt-3">
                  <label className="flex items-center gap-2 text-xs font-bold">
                    <Switch checked={isFeatured(watch)} onChange={(on) => toggleFeatured(watch, on)} label={`Feature ${watch.name}`} />
                    Featured
                  </label>
                  <div className="flex gap-1.5">
                    <IconButton label={`View ${watch.name} on the site`} onClick={() => window.open(localPath(watchPath(watch.slug)), "_blank")}>
                      <Eye strokeWidth={1.5} />
                    </IconButton>
                    {watch.custom && (
                      <>
                        <IconButton label={`Edit ${watch.name}`} onClick={() => setEditing(watch)}>
                          <Pencil strokeWidth={1.5} />
                        </IconButton>
                        <IconButton label={`Delete ${watch.name}`} danger onClick={() => setDeleting(watch)}>
                          <Trash2 strokeWidth={1.5} />
                        </IconButton>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ProductFormModal
        open={adding || editing !== null}
        onOpenChange={(open) => {
          if (!open) {
            setAdding(false)
            setEditing(null)
            if (params.get("new")) router.replace(window.location.pathname)
          }
        }}
        collections={collections}
        product={editing ?? undefined}
        defaultCollection={filter !== "all" ? filter : undefined}
        onSaved={() => router.refresh()}
      />

      <PriceModal watch={pricing} onClose={() => setPricing(null)} onSaved={() => router.refresh()} />

      <ConfirmDelete
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name ?? "product"}?`}
        text="The product is removed from the shop with its photos, price and video. It goes to the Recycle bin, where you can restore it for 30 days."
        confirmLabel="Move to bin"
        busyLabel="Moving…"
        onConfirm={async () => {
          if (!deleting) return
          await adminRequest(`/api/admin/products/${deleting.slug}`, { method: "DELETE" })
          router.refresh()
        }}
      />

      <ConfirmDelete
        open={removingCollection !== null}
        onOpenChange={(open) => !open && setRemovingCollection(null)}
        title={`Delete the ${removingCollection?.label ?? ""} collection?`}
        text="The collection has no products and is removed from the shop's tabs and menu. It goes to the Recycle bin, where you can restore it for 30 days."
        confirmLabel="Move to bin"
        busyLabel="Moving…"
        onConfirm={async () => {
          if (!removingCollection) return
          await adminRequest(`/api/admin/collections?id=${encodeURIComponent(removingCollection.id)}`, { method: "DELETE" })
          if (filter === removingCollection.id) setFilter("all")
          router.refresh()
        }}
      />
    </>
  )
}

/** Set or clear one product's price. Without a price it shows "Price on request" and can't go in the cart. */
function PriceModal({ watch, onClose, onSaved }: { watch: Watch | null; onClose: () => void; onSaved: () => void }) {
  const [value, setValue] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [openedFor, setOpenedFor] = useState<string | null>(null)
  if ((watch?.slug ?? null) !== openedFor) {
    setOpenedFor(watch?.slug ?? null)
    setValue(watch?.price ? String(watch.price) : "")
    setError("")
  }

  const save = async (price: string) => {
    if (!watch) return
    const n = price.trim() ? Number(price) : 0
    if (!Number.isFinite(n) || n < 0 || n > 1_000_000) return setError("Enter a price between 0 and 1,000,000.")
    setBusy(true)
    setError("")
    try {
      await adminRequest("/api/admin/price", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: watch.slug, price: n }),
      })
      onSaved()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the price.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminModal
      open={watch !== null}
      onOpenChange={(open) => !open && onClose()}
      size="sm"
      title={`Price of ${watch?.name ?? ""}`}
      description="Customers see this price and can add the watch to their cart."
      footer={
        <>
          {watch?.price ? (
            <button type="button" disabled={busy} onClick={() => save("")} className="btn btn-filled btn-light me-auto text-xs disabled:opacity-60">
              Remove price
            </button>
          ) : null}
          <button type="button" onClick={onClose} className="btn btn-filled btn-light text-xs">
            Cancel
          </button>
          <button type="button" disabled={busy} onClick={() => save(value)} className="btn btn-filled btn-dark text-xs disabled:opacity-60">
            {busy ? "Saving…" : "Save price"}
          </button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save(value)
        }}
        className="grid gap-3"
      >
        <label className="grid gap-1.5">
          <span className="text-sm font-bold">Price ({CURRENCY})</span>
          <input
            autoFocus
            type="number"
            inputMode="decimal"
            min="0"
            max="1000000"
            step="0.01"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="field"
            placeholder="e.g. 299"
          />
        </label>
        <ErrorNote>{error}</ErrorNote>
      </form>
    </AdminModal>
  )
}
