"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { ImagePlus, Plus, X } from "lucide-react"
import type { Collection } from "@/lib/catalog-shared"
import { cn } from "@/lib/utils"
import type { Watch } from "@/lib/watches"
import { AdminModal } from "./admin-modal"
import { adminRequest, ErrorNote, Switch } from "./admin-ui"
import { type PricingValue, PricingFields, pricingErrors, pricingFrom } from "./pricing-fields"
import { uploadDirect } from "./direct-upload"

/** The product page needs at least 4 photos (cover, gallery, craft section with photo 4, colours); up to 6. */
const MIN_PHOTOS = 4
const MAX_PHOTOS = 6
const NEW = "__new__"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  collections: Collection[]
  /** Editing this product (added in the admin); adding a new one when undefined. */
  product?: Watch
  defaultCollection?: string
  onSaved: (slug: string) => void
}

/**
 * Add or edit a product: choose a collection (or create one here), title, short description, description,
 * up to six photos (one per colour, each named), the product page text, and whether it is in the Hero (Featured).
 */
export function ProductFormModal({ open, onOpenChange, collections, product, defaultCollection, onSaved }: Props) {
  const [list, setList] = useState(collections)
  const [collection, setCollection] = useState("")
  const [newLabel, setNewLabel] = useState("")
  const [newTagline, setNewTagline] = useState("")
  const [keep, setKeep] = useState<string[]>([])
  const [photos, setPhotos] = useState<File[]>([])
  const [featured, setFeatured] = useState(false)
  const [pricing, setPricing] = useState<PricingValue>(pricingFrom())
  const [pricingErrs, setPricingErrs] = useState<Record<string, string>>({})
  /** Colour name per photo, keyed by the photo's URL (kept photos) or preview URL (new photos). */
  const [colourNames, setColourNames] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState("")
  const [error, setError] = useState("")
  const fileInput = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  // Reset the form each time it opens.
  const [openedFor, setOpenedFor] = useState<string | null>(null)
  const key = open ? (product?.slug ?? "new") : null
  if (key !== openedFor) {
    setOpenedFor(key)
    if (key) {
      setList(collections)
      setCollection(product?.line ?? defaultCollection ?? collections[0]?.id ?? "")
      setNewLabel("")
      setNewTagline("")
      setKeep(product?.images ?? [])
      setPhotos([])
      setFeatured(product?.featured ?? false)
      setPricing(pricingFrom(product?.pricing, product?.stock))
      setPricingErrs({})
      setColourNames(Object.fromEntries((product?.images ?? []).map((src, i) => [src, product?.colours[i]?.startsWith("Photo ") ? "" : (product?.colours[i] ?? "")])))
      setError("")
    }
  }

  const previews = useMemo(() => photos.map((file) => ({ file, url: URL.createObjectURL(file) })), [photos])
  useEffect(() => () => previews.forEach((p) => URL.revokeObjectURL(p.url)), [previews])

  const total = keep.length + photos.length

  const addFiles = (files: FileList | null) => {
    if (!files) return
    const images = [...files].filter((f) => f.type.startsWith("image/"))
    setPhotos((current) => [...current, ...images].slice(0, Math.max(0, MAX_PHOTOS - keep.length)))
    if (fileInput.current) fileInput.current.value = ""
  }

  const createCollection = async () => {
    setError("")
    try {
      const { collection: created } = await adminRequest("/api/admin/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: newLabel, tagline: newTagline }),
      })
      setList((current) => [...current, { ...created, custom: true }])
      setCollection(created.id)
      setNewLabel("")
      setNewTagline("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the collection.")
    }
  }

  const submit = async () => {
    const form = formRef.current
    if (!form || !form.reportValidity()) return
    if (collection === NEW) return setError("Create the new collection first, or choose an existing one.")
    if (total < MIN_PHOTOS) return setError(`Add at least ${MIN_PHOTOS} photos (one per colour). The product page uses photo 1 as the cover and photo 4 in the craft section.`)
    const errs = pricingErrors(pricing)
    setPricingErrs(errs)
    if (Object.keys(errs).length) return setError("Check the price and stock.")
    const data = new FormData(form)
    data.set("showPrice", pricing.showPrice ? "on" : "off")
    data.set("price", pricing.price)
    data.set("salePrice", pricing.salePrice)
    data.set("stock", pricing.stock)
    data.set("collection", collection)
    if (featured) data.set("featured", "on")
    keep.forEach((src) => data.append("keep", src))
    data.set("colours", JSON.stringify([...keep.map((src) => colourNames[src] ?? ""), ...previews.map((p) => colourNames[p.url] ?? "")]))
    setBusy(true)
    setError("")
    try {
      // New photos go straight from this browser to Cloudinary; the server checks them there.
      const uploads = []
      for (const [i, file] of photos.entries()) {
        setStep(photos.length > 1 ? `Uploading photo ${i + 1} of ${photos.length}…` : "Uploading photo…")
        uploads.push(await uploadDirect(file, "image"))
      }
      data.set("uploads", JSON.stringify(uploads))
      setStep("Saving…")
      const { slug } = await adminRequest(product ? `/api/admin/products/${product.slug}` : "/api/admin/products", {
        method: product ? "PATCH" : "POST",
        body: data,
      })
      onSaved(slug)
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the product.")
    } finally {
      setBusy(false)
      setStep("")
    }
  }

  return (
    <AdminModal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={product ? `Edit ${product.name}` : "Add a product"}
      description={product ? "Change the details and photos of this product." : "Choose its collection, then give it a title, descriptions and photos."}
      footer={
        <>
          <button type="button" onClick={() => onOpenChange(false)} className="btn btn-filled btn-light text-xs">
            Cancel
          </button>
          <button type="button" disabled={busy} onClick={submit} className="btn btn-filled btn-dark text-xs disabled:opacity-60">
            {busy ? step || "Saving…" : product ? "Save changes" : "Add product"}
          </button>
        </>
      }
    >
      <form ref={formRef} onSubmit={(e) => e.preventDefault()} className="grid gap-5">
        {/* 1. Collection */}
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-bold">Collection</legend>
          <div className="flex flex-wrap gap-2">
            {list.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={collection === c.id}
                onClick={() => setCollection(c.id)}
                className={cn("btn btn-filled text-[0.6875rem] [--btn-height:2.25rem] [--padding:1rem]", collection === c.id ? "btn-dark" : "btn-light")}
              >
                {c.label}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={collection === NEW}
              onClick={() => setCollection(NEW)}
              className={cn("btn btn-filled gap-1.5 text-[0.6875rem] [--btn-height:2.25rem] [--padding:1rem] [&_svg]:size-3.5", collection === NEW ? "btn-dark" : "btn-light")}
            >
              <Plus strokeWidth={2} />
              New collection
            </button>
          </div>
          {collection === NEW && (
            <div className="mt-2 grid gap-3 rounded-xl bg-surface p-4 ring-1 ring-grey/40 s:grid-cols-[1fr_1.4fr_auto] s:items-end">
              <label className="grid gap-1.5">
                <span className="text-xs font-bold">Collection name</span>
                <input value={newLabel} onChange={(e) => setNewLabel(e.target.value)} className="field" placeholder="e.g. Heritage" maxLength={60} />
              </label>
              <label className="grid gap-1.5">
                <span className="text-xs font-bold">Tagline (optional)</span>
                <input value={newTagline} onChange={(e) => setNewTagline(e.target.value)} className="field" placeholder="e.g. Vintage-inspired classics" maxLength={120} />
              </label>
              <button type="button" disabled={!newLabel.trim()} onClick={createCollection} className="btn btn-filled btn-dark h-12 text-xs disabled:opacity-50">
                Create
              </button>
            </div>
          )}
        </fieldset>

        {/* 2. Title and descriptions */}
        <div className="grid gap-4 m:grid-cols-2">
          <label className="grid gap-1.5">
            <span className="text-sm font-bold">Title</span>
            <input name="name" required defaultValue={product?.name} className="field" placeholder="e.g. Marz Heritage" maxLength={80} />
          </label>
          <label className="grid gap-1.5">
            <span className="text-sm font-bold">Short description</span>
            <input name="tagline" required defaultValue={product?.tagline} className="field" placeholder="e.g. Sunray dial, steel bracelet" maxLength={160} />
          </label>
        </div>
        <fieldset className="grid gap-3">
          <legend className="mb-2 text-sm font-bold">Price and stock</legend>
          <PricingFields value={pricing} onChange={setPricing} errors={pricingErrs} />
        </fieldset>
        <label className="grid gap-1.5">
          <span className="text-sm font-bold">Description</span>
          <textarea name="description" required rows={4} defaultValue={product?.description} className="field resize-y py-3" placeholder="Describe the case, dial, bracelet and movement." maxLength={2000} />
        </label>

        {/* 3. Photos from this device */}
        <div className="grid gap-2">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-bold">Photos</span>
            <span className="text-xs text-dark-grey">
              {total} of {MIN_PHOTOS}–{MAX_PHOTOS} · photo 1 is the cover, photo 4 the craft section
            </span>
          </div>
          <div className="grid grid-cols-3 gap-3 s:grid-cols-4 m:grid-cols-6">
            {keep.map((src, i) => (
              <Thumb
                key={src}
                src={src}
                main={i === 0}
                colour={colourNames[src] ?? ""}
                onColour={(name) => setColourNames((c) => ({ ...c, [src]: name }))}
                onRemove={() => setKeep((k) => k.filter((s) => s !== src))}
              />
            ))}
            {previews.map((p, i) => (
              <Thumb
                key={p.url}
                src={p.url}
                main={keep.length === 0 && i === 0}
                colour={colourNames[p.url] ?? ""}
                onColour={(name) => setColourNames((c) => ({ ...c, [p.url]: name }))}
                onRemove={() => setPhotos((list) => list.filter((f) => f !== p.file))}
              />
            ))}
            {total < MAX_PHOTOS && (
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  addFiles(e.dataTransfer.files)
                }}
                className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-grey text-dark-grey transition-colors hover:border-bordeaux hover:bg-surface hover:text-bordeaux"
              >
                <span className="grid justify-items-center gap-1 text-xs font-bold">
                  <ImagePlus className="size-6" strokeWidth={1.5} />
                  Add photos
                </span>
              </button>
            )}
          </div>
          <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => addFiles(e.target.files)} />
          <p className="text-xs text-dark-grey">
            JPG, PNG, WebP or AVIF, up to 10 MB each. One photo per colour: name each colour under its photo (shown on the product page and in the
            cart). Photos on a plain white background look best.
          </p>
        </div>

        {/* 4. Product page: the same sections every watch page has */}
        <fieldset className="grid gap-4 rounded-xl p-4 ring-1 ring-grey/40">
          <legend className="px-1 text-sm font-bold">Product page</legend>
          <p className="-mt-2 text-xs text-dark-grey">
            The text of the watch&apos;s own page, in the same sections as every Marz watch. Leave a field empty to use the short description
            and description above.
          </p>
          <div className="grid gap-4 m:grid-cols-2">
            <label className="grid gap-1.5">
              <span className="text-xs font-bold">Headline (large title under the cover photo)</span>
              <input name="headline" defaultValue={product?.story.headline} maxLength={120} className="field" placeholder="e.g. Bold by design" />
            </label>
            <label className="grid gap-1.5">
              <span className="text-xs font-bold">Model card line (under the name)</span>
              <input name="spec" defaultValue={product?.story.spec} maxLength={160} className="field" placeholder="e.g. Steel case, sunray dial, date" />
            </label>
          </div>
          <label className="grid gap-1.5">
            <span className="text-xs font-bold">Opening line (bold, next to the headline)</span>
            <input name="intro" defaultValue={product?.story.intro} maxLength={300} className="field" placeholder="e.g. Polished steel, framed in black." />
          </label>
          <label className="grid gap-1.5">
            <span className="text-xs font-bold">Story (paragraph after the opening line)</span>
            <textarea name="story" defaultValue={product?.story.story} rows={3} maxLength={2000} className="field resize-y py-3" />
          </label>
          <div className="grid gap-4 m:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <label className="grid gap-1.5">
              <span className="text-xs font-bold">Craft section title</span>
              <input name="craftHeading" defaultValue={product?.story.craft.heading} maxLength={120} className="field" placeholder="e.g. Built around the details" />
            </label>
            <label className="grid gap-1.5">
              <span className="text-xs font-bold">Craft section text</span>
              <textarea name="craftText" defaultValue={product?.story.craft.text} rows={3} maxLength={1200} className="field resize-y py-3" />
            </label>
          </div>
        </fieldset>

        {/* 5. Hero (Featured) */}
        <div className="flex items-center justify-between gap-4 rounded-xl bg-surface px-4 py-3 ring-1 ring-grey/40">
          <div>
            <p className="text-sm font-bold">Hero (Featured)</p>
            <p className="text-xs text-dark-grey">
              Show this watch in the home page Hero and the menu. Up to 3 watches: turning it on when 3 are featured replaces the one
              featured longest ago.
            </p>
          </div>
          <Switch checked={featured} onChange={setFeatured} label="Hero (Featured)" />
        </div>

        <ErrorNote>{error}</ErrorNote>
      </form>
    </AdminModal>
  )
}

function Thumb({ src, main, colour, onColour, onRemove }: { src: string; main?: boolean; colour: string; onColour: (name: string) => void; onRemove: () => void }) {
  return (
    <div className="grid gap-1.5">
      <div className="group relative aspect-square overflow-hidden rounded-xl bg-surface ring-1 ring-grey/40">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="product-photo size-full object-contain p-1.5" />
        {main && <span className="absolute start-1.5 top-1.5 rounded-full bg-ink px-1.5 py-px text-[0.5625rem] font-bold tracking-[0.06em] text-rose-gold uppercase">Main</span>}
        <button
          type="button"
          aria-label="Remove photo"
          onClick={onRemove}
          className="absolute end-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-ink/80 text-blush opacity-100 transition-opacity hover:bg-[#a3242f] m:opacity-0 m:group-hover:opacity-100 [&_svg]:size-3.5"
        >
          <X strokeWidth={2} />
        </button>
      </div>
      <input
        value={colour}
        onChange={(e) => onColour(e.target.value)}
        maxLength={60}
        aria-label="Colour name"
        placeholder="Colour"
        className="h-8 w-full rounded-md border border-ink/15 bg-white px-2 text-xs outline-none focus:border-bordeaux"
      />
    </div>
  )
}
