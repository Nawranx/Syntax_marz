"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Eye, Pencil, Plus, Tag, Trash2, X } from "lucide-react"
import { type Collection, watchesIn } from "@/lib/catalog-shared"
import { formatPrice } from "@/lib/money"
import { localPath } from "@/lib/site"
import { cn } from "@/lib/utils"
import { type Watch, watchPath } from "@/lib/watches"
import { AdminModal } from "./admin-modal"
import { adminRequest, Badge, ConfirmDelete, ErrorNote, IconButton, Switch } from "./admin-ui"
import { type PricingValue, PricingFields, pricingErrors, pricingFrom } from "./pricing-fields"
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
  /** Selected products (slugs) for deleting several at once. */
  const [selected, setSelected] = useState<string[]>([])
  const [bulkDeleting, setBulkDeleting] = useState(false)

  const catalog = { collections, watches }
  const shown = filter === "all" ? watches : watchesIn(catalog, filter)
  const isFeatured = (w: Watch) => featured[w.slug] ?? w.featured
  const removingCount = removingCollection ? watchesIn(catalog, removingCollection.id).length : 0
  const chosen = selected.filter((slug) => watches.some((w) => w.slug === slug))
  const allShownSelected = shown.length > 0 && shown.every((w) => chosen.includes(w.slug))
  const toggle = (slug: string) => setSelected((list) => (list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug]))
  const toggleAllShown = () =>
    setSelected((list) => (allShownSelected ? list.filter((s) => !shown.some((w) => w.slug === s)) : [...new Set([...list, ...shown.map((w) => w.slug)])]))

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

      {/* Select several products to move them to the recycle bin together. */}
      <div className="sticky top-2 z-20 mb-4 flex flex-wrap items-center gap-3 rounded-xl bg-white px-4 py-2.5 ring-1 ring-grey/40">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-bold">
          <input type="checkbox" checked={allShownSelected} onChange={toggleAllShown} className="size-4 accent-[#4A1624]" />
          Select all{filter !== "all" ? " in this collection" : ""} ({shown.length})
        </label>
        <span className="text-sm text-dark-grey">{chosen.length ? `${chosen.length} selected` : "Tick products to select them"}</span>
        {chosen.length > 0 && (
          <>
            <button type="button" onClick={() => setSelected([])} className="text-xs font-bold text-accent hover:underline">
              Clear
            </button>
            <button
              type="button"
              onClick={() => setBulkDeleting(true)}
              className="btn btn-filled ms-auto gap-2 text-xs text-white [--btn-height:2.25rem] [--container:#a3242f] [&_svg]:size-4"
            >
              <Trash2 strokeWidth={1.75} />
              Delete selected ({chosen.length})
            </button>
          </>
        )}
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
                className={cn("btn btn-filled text-[0.6875rem] [--btn-height:2.25rem] [--padding:1rem]", filter === c.id ? "btn-dark" : "btn-light", c.id !== "all" && "pe-9")}
              >
                {c.label}
                <span className="ms-1 opacity-70">{count}</span>
              </button>
              {c.id !== "all" && (
                <button
                  type="button"
                  aria-label={`Delete the ${c.label} collection`}
                  title={`Delete the ${c.label} collection`}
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
            <li
              key={watch.slug}
              className={cn(
                "flex flex-col overflow-hidden rounded-2xl bg-white ring-1 transition-shadow hover:shadow-[0_18px_40px_-22px_rgb(26_10_14/0.45)]",
                chosen.includes(watch.slug) ? "ring-2 ring-bordeaux" : "ring-grey/40",
              )}
            >
              <div className="relative aspect-square bg-surface">
                <label className="absolute end-3 top-3 z-10 grid size-8 cursor-pointer place-items-center rounded-full bg-white/90 shadow-sm ring-1 ring-grey/50" title={`Select ${watch.name}`}>
                  <input type="checkbox" checked={chosen.includes(watch.slug)} onChange={() => toggle(watch.slug)} aria-label={`Select ${watch.name}`} className="size-4 accent-[#4A1624]" />
                </label>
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
                    title={`Price and stock of ${watch.name}`}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-bold ring-1 transition-colors [&_svg]:size-3.5",
                      watch.price ? "text-bordeaux ring-bordeaux/30 hover:bg-bordeaux hover:text-blush" : "text-dark-grey ring-grey/50 hover:bg-rose-gold hover:text-ink",
                    )}
                  >
                    <Tag strokeWidth={1.5} />
                    {watch.price ? formatPrice(watch.price) : watch.pricing && !watch.pricing.showPrice ? "Price hidden" : "Set price"}
                    {watch.discountPercent ? <span className="rounded-full bg-bordeaux px-1.5 text-[0.625rem] text-white">-{watch.discountPercent}%</span> : null}
                  </button>
                </span>
                <span className="text-xs">
                  {watch.stock == null ? (
                    <span className="text-dark-grey">Stock not tracked</span>
                  ) : watch.stock === 0 ? (
                    <span className="font-bold text-[#a3242f]">Out of stock</span>
                  ) : (
                    <span className={cn(watch.stock <= 5 ? "font-bold text-[#9a5b12]" : "text-dark-grey")}>{watch.stock} in stock</span>
                  )}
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
        open={bulkDeleting}
        onOpenChange={setBulkDeleting}
        title={`Delete ${chosen.length} ${chosen.length === 1 ? "product" : "products"}?`}
        text={
          <>
            {chosen.length === 1 ? "This product is" : "These products are"} removed from the shop:{" "}
            <strong className="text-light-black">{watches.filter((w) => chosen.includes(w.slug)).map((w) => w.name).join(", ")}</strong>. They go to the Recycle bin, where an
            admin can restore them for 30 days.
          </>
        }
        confirmLabel="Move to bin"
        busyLabel="Moving…"
        onConfirm={async () => {
          await adminRequest("/api/admin/products/bulk", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slugs: chosen }) })
          setSelected([])
          router.refresh()
        }}
      />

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
        text={
          removingCount ? (
            <>
              <strong className="text-light-black">
                This collection has {removingCount} {removingCount === 1 ? "product" : "products"}.
              </strong>{" "}
              The collection and all its products are removed from the shop and go to the Recycle bin together. Restoring the collection brings its
              products back.
            </>
          ) : (
            "The collection has no products and is removed from the shop's tabs and menu. It goes to the Recycle bin, where an admin can restore it for 30 days."
          )
        }
        typeToConfirm={removingCount ? removingCollection?.label : undefined}
        confirmLabel={removingCount ? `Move collection and ${removingCount} products to bin` : "Move to bin"}
        busyLabel="Moving…"
        onConfirm={async () => {
          if (!removingCollection) return
          await adminRequest(`/api/admin/collections?id=${encodeURIComponent(removingCollection.id)}${removingCount ? "&withProducts=1" : ""}`, { method: "DELETE" })
          if (filter === removingCollection.id) setFilter("all")
          router.refresh()
        }}
      />
    </>
  )
}

/** Price and stock of one product: show price, price, discount price and stock. */
function PriceModal({ watch, onClose, onSaved }: { watch: Watch | null; onClose: () => void; onSaved: () => void }) {
  const [value, setValue] = useState<PricingValue>(pricingFrom())
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [openedFor, setOpenedFor] = useState<string | null>(null)
  if ((watch?.slug ?? null) !== openedFor) {
    setOpenedFor(watch?.slug ?? null)
    setValue(pricingFrom(watch?.pricing, watch?.stock))
    setErrors({})
    setError("")
  }

  const save = async () => {
    if (!watch) return
    const errs = pricingErrors(value)
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    setError("")
    const response = await fetch("/api/admin/price", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: watch.slug, ...value }),
    })
    const data = await response.json().catch(() => ({}))
    setBusy(false)
    if (!response.ok) {
      setErrors(data.errors ?? {})
      return setError(data.error || "Could not save.")
    }
    onSaved()
    onClose()
  }

  return (
    <AdminModal
      open={watch !== null}
      onOpenChange={(open) => !open && !busy && onClose()}
      title={`Price and stock: ${watch?.name ?? ""}`}
      description="Show or hide the price, add a discount (shown as a percentage) and set how many are in stock."
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-filled btn-light text-xs">
            Cancel
          </button>
          <button type="button" disabled={busy} onClick={save} className="btn btn-filled btn-dark text-xs disabled:opacity-60">
            {busy ? "Saving…" : "Save"}
          </button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
        className="grid gap-3"
      >
        <PricingFields value={value} onChange={setValue} errors={errors} />
        <ErrorNote>{error}</ErrorNote>
        <button type="submit" hidden />
      </form>
    </AdminModal>
  )
}
