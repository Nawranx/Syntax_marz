import "server-only"
import { revalidatePath } from "next/cache"
import { UploadError } from "@/lib/cloudinary"

/** JSON error response for the admin API. */
export function fail(message: string, status = 400) {
  return Response.json({ error: message }, { status })
}

/** After a change in the admin: rebuild every cached page of the shop and the admin. */
export function refreshSite() {
  revalidatePath("/", "layout")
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

/** Price field: 0 when empty; NaN when not a valid price (0 to 1,000,000). */
export function priceField(form: FormData, key = "price") {
  const raw = text(form, key, 20)
  if (!raw) return 0
  const price = Number(raw)
  return Number.isFinite(price) && price >= 0 && price <= 1_000_000 ? price : Number.NaN
}
