import { UploadError } from "@/lib/cloudinary"
import { frontendSettings } from "@/lib/env"

/** JSON error response for the admin API. */
export function fail(message: string, status = 400) {
  return Response.json({ error: message }, { status })
}

/**
 * After a change: ask the shop frontend to refresh its cached pages (POST /api/revalidate with the shared
 * secret). Never fails the request that made the change; a missed refresh only delays it until the cache
 * expires on its own.
 */
export function refreshSite() {
  const { url, secret } = frontendSettings()
  if (!url || !secret) return
  void fetch(`${url}/api/revalidate`, { method: "POST", headers: { "x-revalidate-secret": secret } }).catch((error: unknown) =>
    console.warn("[revalidate] could not reach the frontend:", (error as Error)?.message ?? error),
  )
}

/** Turn an error thrown while handling a request into a clean JSON response. */
export function failFrom(error: unknown) {
  if (error instanceof UploadError) return fail(error.message, 400)
  console.error(error)
  return fail("Something went wrong. Please try again.", 500)
}

export function text(form: FormData, key: string, max = 4000) {
  return String(form.get(key) ?? "").trim().slice(0, max)
}

/** Files of a form field, ignoring the empty entry browsers send when nothing was chosen. */
export function files(form: FormData, key: string) {
  return form.getAll(key).filter((f): f is File => f instanceof File && f.size > 0)
}

/** Files the browser uploaded straight to Cloudinary: form field holding JSON [{ publicId, name }]. */
export function directUploads(form: FormData, key = "uploads") {
  try {
    const list = JSON.parse(String(form.get(key) ?? "[]"))
    if (!Array.isArray(list)) return []
    return list
      .filter((u): u is { publicId: string; name?: string } => typeof u?.publicId === "string")
      .map((u) => ({ publicId: u.publicId, name: String(u.name ?? "") }))
  } catch {
    return []
  }
}

/** Price field: 0 when empty; NaN when not a valid price (0 to 1,000,000). */
export function priceField(form: FormData, key = "price") {
  const raw = text(form, key, 20)
  if (!raw) return 0
  const price = Number(raw)
  return Number.isFinite(price) && price >= 0 && price <= 1_000_000 ? price : Number.NaN
}

/** Product page copy fields of the product form (empty ones are stored as null: default copy is used). */
export function pageCopy(form: FormData) {
  const field = (key: string, max: number) => text(form, key, max) || null
  return {
    headline: field("headline", 120),
    intro: field("intro", 300),
    story: field("story", 2000),
    craftHeading: field("craftHeading", 120),
    craftText: field("craftText", 1200),
    spec: field("spec", 160),
  }
}

/** Colour name for each photo, in the final photo order (form field "colours": JSON array of strings). */
export function colourNames(form: FormData) {
  try {
    const list = JSON.parse(String(form.get("colours") ?? "[]"))
    return Array.isArray(list) ? list.map((c) => String(c ?? "").trim().slice(0, 60)) : []
  } catch {
    return []
  }
}
