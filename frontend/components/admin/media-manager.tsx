"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Eye, Film, RotateCcw, Trash2, Upload } from "lucide-react"
import type { VideoSource } from "@/lib/videos"
import { AdminModal } from "./admin-modal"
import { adminRequest, Badge, ConfirmDelete, ErrorNote, IconButton, Section } from "./admin-ui"

export type MediaVideo = { src: string; type: string; name?: string }
export type ProductMedia = { slug: string; name: string; kicker: string; image: string; source: VideoSource; video?: MediaVideo }

const SOURCE_LABEL: Record<VideoSource, string> = {
  uploaded: "Uploaded",
  footage: "Real footage",
  generated: "Generated",
  off: "Turned off",
  none: "No video",
}

type Target = { kind: "hero" } | { kind: "product"; item: ProductMedia }

/**
 * Media: the home page hero video and every product's video. View, add, replace and delete each one in a
 * pop-up; deleting a product video turns it off, and "Restore" goes back to the default film.
 */
export function MediaManager({ hero, products }: { hero: MediaVideo | null; products: ProductMedia[] }) {
  const router = useRouter()
  const [viewing, setViewing] = useState<{ title: string; video: MediaVideo; poster?: string } | null>(null)
  const [uploading, setUploading] = useState<Target | null>(null)
  const [deleting, setDeleting] = useState<Target | null>(null)

  const titleOf = (t: Target) => (t.kind === "hero" ? "the hero video" : `the ${t.item.name} video`)
  const urlOf = (t: Target) => (t.kind === "hero" ? "/api/admin/media/hero" : `/api/admin/media/products/${t.item.slug}`)

  return (
    <>
      <Section title="Hero video" description="Plays full screen at the top of the home page, muted and looping.">
        <div className="grid gap-5 overflow-hidden rounded-2xl bg-white p-4 ring-1 ring-grey/40 m:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] m:p-5">
          <div className="relative aspect-video overflow-hidden rounded-xl bg-ink">
            {hero ? (
              <video src={hero.src} muted loop playsInline autoPlay className="size-full object-cover" />
            ) : (
              <div className="grid size-full place-items-center text-center text-blush/70">
                <div className="grid justify-items-center gap-2 text-sm">
                  <Film className="size-8" strokeWidth={1.25} />
                  No hero video: the home page shows the first featured watch.
                </div>
              </div>
            )}
          </div>
          <div className="flex flex-col justify-between gap-4">
            <div>
              <div className="mb-2 flex items-center gap-2">{hero ? <Badge tone="gold">Live on the home page</Badge> : <Badge tone="muted">Not set</Badge>}</div>
              <p className="text-sm text-dark-grey">{hero ? hero.name || "Hero video" : "Upload a landscape video (MP4 or WebM). It plays without sound."}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {hero && (
                <button type="button" onClick={() => setViewing({ title: "Hero video", video: hero })} className="btn btn-filled btn-light gap-2 text-xs [&_svg]:size-4">
                  <Eye strokeWidth={1.5} />
                  View
                </button>
              )}
              <button type="button" onClick={() => setUploading({ kind: "hero" })} className="btn btn-filled btn-dark gap-2 text-xs [&_svg]:size-4">
                <Upload strokeWidth={1.5} />
                {hero ? "Replace" : "Add video"}
              </button>
              {hero && (
                <button type="button" onClick={() => setDeleting({ kind: "hero" })} className="btn btn-filled gap-2 text-xs text-[#8f1f2a] [--container:transparent] ring-1 ring-[#a3242f]/30 hover:bg-[#a3242f] hover:text-white [&_svg]:size-4">
                  <Trash2 strokeWidth={1.5} />
                  Delete
                </button>
              )}
            </div>
          </div>
        </div>
      </Section>

      <Section title="Product videos" description="The video that opens as you scroll on each product page.">
        <ul className="grid grid-cols-1 gap-4 xs:grid-cols-2 m:grid-cols-3 l:grid-cols-4 xl:grid-cols-5">
          {products.map((item) => (
            <li key={item.slug} className="flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-grey/40">
              <button
                type="button"
                disabled={!item.video}
                onClick={() => item.video && setViewing({ title: item.name, video: item.video, poster: item.image })}
                className="group relative aspect-video overflow-hidden bg-surface disabled:cursor-default"
                aria-label={item.video ? `Play the ${item.name} video` : `${item.name} has no video`}
              >
                {item.video ? (
                  <video src={`${item.video.src}#t=1`} poster={item.image} muted preload="metadata" playsInline className="size-full object-cover" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.image} alt="" loading="lazy" className="product-photo size-full object-contain p-3 opacity-60" />
                )}
                {item.video && (
                  <span className="absolute inset-0 grid place-items-center bg-ink/0 transition-colors group-hover:bg-ink/30">
                    <span className="grid size-11 place-items-center rounded-full bg-white/90 text-bordeaux opacity-0 shadow-lg transition-opacity group-hover:opacity-100 [&_svg]:size-5">
                      <Eye strokeWidth={1.5} />
                    </span>
                  </span>
                )}
              </button>
              <div className="flex flex-1 flex-col gap-1 border-t border-grey/30 p-4">
                <span className="text-[0.6875rem] font-bold tracking-[0.1em] text-kicker uppercase">{item.kicker}</span>
                <span className="font-[family-name:var(--font-display)] text-lg leading-tight font-medium">{item.name}</span>
                <span className="mt-1">
                  <Badge tone={item.source === "uploaded" ? "gold" : item.source === "off" || item.source === "none" ? "muted" : "neutral"}>{SOURCE_LABEL[item.source]}</Badge>
                </span>
                <div className="mt-auto flex flex-wrap justify-end gap-1.5 border-t border-grey/30 pt-3">
                  {item.video && (
                    <IconButton label={`View the ${item.name} video`} onClick={() => setViewing({ title: item.name, video: item.video!, poster: item.image })}>
                      <Eye strokeWidth={1.5} />
                    </IconButton>
                  )}
                  <IconButton label={item.source === "uploaded" ? `Replace the ${item.name} video` : `Add a video for ${item.name}`} onClick={() => setUploading({ kind: "product", item })}>
                    <Upload strokeWidth={1.5} />
                  </IconButton>
                  {(item.source === "uploaded" || item.source === "off") && (
                    <IconButton
                      label="Restore the default video"
                      onClick={async () => {
                        await adminRequest(`/api/admin/media/products/${item.slug}?reset=1`, { method: "DELETE" })
                        router.refresh()
                      }}
                    >
                      <RotateCcw strokeWidth={1.5} />
                    </IconButton>
                  )}
                  {item.video && (
                    <IconButton label={`Delete the ${item.name} video`} danger onClick={() => setDeleting({ kind: "product", item })}>
                      <Trash2 strokeWidth={1.5} />
                    </IconButton>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <AdminModal open={viewing !== null} onOpenChange={(open) => !open && setViewing(null)} size="lg" title={viewing?.title ?? "Video"}>
        {viewing && (
          <video key={viewing.video.src} controls autoPlay muted loop playsInline poster={viewing.poster} className="aspect-video w-full rounded-xl bg-ink object-contain">
            <source src={viewing.video.src} type={viewing.video.type} />
          </video>
        )}
      </AdminModal>

      <UploadModal
        target={uploading}
        title={uploading ? `${uploading.kind === "hero" ? (hero ? "Replace" : "Add") : uploading.item.source === "uploaded" ? "Replace" : "Add"} ${titleOf(uploading)}` : ""}
        url={uploading ? urlOf(uploading) : ""}
        onClose={() => setUploading(null)}
        onDone={() => router.refresh()}
      />

      <ConfirmDelete
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={deleting ? `Delete ${titleOf(deleting)}?` : "Delete?"}
        text={
          deleting?.kind === "hero"
            ? "The home page goes back to showing the first featured watch. An uploaded video goes to the Recycle bin for 30 days."
            : "The product page shows the slow photo film instead. An uploaded video goes to the Recycle bin for 30 days."
        }
        onConfirm={async () => {
          if (!deleting) return
          await adminRequest(urlOf(deleting), { method: "DELETE" })
          router.refresh()
        }}
      />
    </>
  )
}

/** Choose a video from this device, preview it, then upload it with a progress bar. */
function UploadModal({ target, title, url, onClose, onDone }: { target: Target | null; title: string; url: string; onClose: () => void; onDone: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState("")
  const input = useRef<HTMLInputElement>(null)
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file])
  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview])

  const close = () => {
    setFile(null)
    setProgress(null)
    setError("")
    onClose()
  }

  const upload = () => {
    if (!file) return
    const data = new FormData()
    data.append("video", file)
    const xhr = new XMLHttpRequest()
    xhr.open("POST", url)
    xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100))
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onDone()
        close()
      } else {
        setProgress(null)
        try {
          setError(JSON.parse(xhr.responseText).error || "The upload failed.")
        } catch {
          setError("The upload failed.")
        }
      }
    }
    xhr.onerror = () => {
      setProgress(null)
      setError("The upload failed. Check your connection and try again.")
    }
    setError("")
    setProgress(0)
    xhr.send(data)
  }

  return (
    <AdminModal
      open={target !== null}
      onOpenChange={(open) => !open && progress === null && close()}
      title={title}
      description="MP4, WebM or MOV, up to 200 MB. Videos play muted and looping on the site."
      footer={
        <>
          <button type="button" disabled={progress !== null} onClick={close} className="btn btn-filled btn-light text-xs disabled:opacity-50">
            Cancel
          </button>
          <button type="button" disabled={!file || progress !== null} onClick={upload} className="btn btn-filled btn-dark gap-2 text-xs disabled:opacity-50 [&_svg]:size-4">
            <Upload strokeWidth={1.5} />
            {progress !== null ? `Uploading ${progress}%` : "Upload"}
          </button>
        </>
      }
    >
      <div className="grid gap-4">
        {preview ? (
          <video src={preview} controls muted playsInline className="aspect-video w-full rounded-xl bg-ink object-contain" />
        ) : (
          <button
            type="button"
            onClick={() => input.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              const dropped = e.dataTransfer.files[0]
              if (dropped?.type.startsWith("video/")) setFile(dropped)
            }}
            className="grid aspect-video w-full place-items-center rounded-xl border-2 border-dashed border-grey text-dark-grey transition-colors hover:border-bordeaux hover:bg-surface hover:text-bordeaux"
          >
            <span className="grid justify-items-center gap-2 text-sm font-bold">
              <Film className="size-8" strokeWidth={1.25} />
              Choose a video, or drop it here
            </span>
          </button>
        )}
        {file && (
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="truncate text-dark-grey">
              {file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB
            </span>
            {progress === null && (
              <button type="button" onClick={() => input.current?.click()} className="shrink-0 font-bold text-accent underline-offset-4 hover:underline">
                Choose another
              </button>
            )}
          </div>
        )}
        {progress !== null && (
          <div className="h-2 overflow-hidden rounded-full bg-surface ring-1 ring-grey/40">
            <div className="h-full rounded-full bg-rose-gold transition-[width] duration-200" style={{ width: `${progress}%` }} />
          </div>
        )}
        <input ref={input} type="file" accept="video/mp4,video/webm,video/quicktime" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <ErrorNote>{error}</ErrorNote>
      </div>
    </AdminModal>
  )
}
