import { v2 as cloudinary } from "cloudinary"
import { cloudinarySettings } from "@/lib/env"
import { db } from "@/lib/db"

/**
 * Product photos and admin videos are stored on Cloudinary and served from its CDN. The admin's browser
 * uploads them straight to Cloudinary with a signature from this server (the API secret never leaves the
 * server); the server then checks each file there and the database keeps its URL and public id.
 */

const FOLDER = "marz"

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"]
export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"]
/** Cloudinary's free plan limits: 10 MB per image, 100 MB per video. */
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024

export class UploadError extends Error {}

let configured = false
function client() {
  if (!configured) {
    const { cloudName, apiKey, apiSecret } = cloudinarySettings()
    if (!cloudName || !apiKey || !apiSecret)
      throw new UploadError("Image storage is not set up: add the Cloudinary cloud name, API key and API secret to the .env file.")
    cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true })
    configured = true
  }
  return cloudinary
}

export type Uploaded = { url: string; publicId: string; width?: number; height?: number; mimeType: string; name: string }

const FOLDERS = { image: `${FOLDER}/products`, video: `${FOLDER}/videos` } as const

/**
 * Signature for one upload straight from the admin's browser to Cloudinary (files never pass through this
 * server, so hosting limits on request size don't apply). Valid for about an hour, for the given folder only.
 */
export function signUpload(kind: "image" | "video") {
  const { cloudName, apiKey, apiSecret } = cloudinarySettings()
  client()
  const timestamp = Math.round(Date.now() / 1000)
  const folder = FOLDERS[kind]
  const signature = cloudinary.utils.api_sign_request({ folder, timestamp }, apiSecret)
  return { cloudName, apiKey, timestamp, folder, signature, resourceType: kind, maxBytes: kind === "image" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES }
}

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
}

/**
 * Check a file the browser uploaded to Cloudinary: it must exist in this account, in the folder for its
 * kind, with an allowed type and size. Returns what the database stores about it.
 */
export async function verifyUpload(publicId: string, kind: "image" | "video", name = ""): Promise<Uploaded> {
  if (typeof publicId !== "string" || !publicId.startsWith(`${FOLDERS[kind]}/`)) throw new UploadError("That upload is not valid. Please upload the file again.")
  let resource: { secure_url: string; public_id: string; format: string; bytes: number; width?: number; height?: number }
  try {
    resource = await client().api.resource(publicId, { resource_type: kind })
  } catch {
    throw new UploadError("That upload could not be found. Please upload the file again.")
  }
  const mimeType = MIME[resource.format?.toLowerCase()] ?? ""
  const allowed = kind === "image" ? IMAGE_TYPES : VIDEO_TYPES
  const max = kind === "image" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES
  if (!allowed.includes(mimeType) || resource.bytes > max) {
    await client().uploader.destroy(publicId, { resource_type: kind }).catch(() => {})
    throw new UploadError(kind === "image" ? "Use JPG, PNG, WebP or AVIF photos up to 10 MB." : "Use an MP4, WebM or MOV video up to 100 MB.")
  }
  return {
    url: resource.secure_url,
    publicId: resource.public_id,
    width: resource.width,
    height: resource.height,
    mimeType,
    name: String(name).slice(0, 200) || resource.public_id.split("/").pop() || "file",
  }
}

/** Clean up product photos the browser uploaded (only in the products folder, and only if nothing uses them). */
export function deleteUploadedPhotos(publicIds: string[]) {
  return deleteUnusedFiles(publicIds.filter((id) => typeof id === "string" && id.startsWith(`${FOLDERS.image}/`)))
}

/**
 * Delete files from Cloudinary, except any still used by a product photo or an order (orders keep showing
 * the photo of what was bought). Failures are logged, never thrown: the database change already happened.
 */
export async function deleteUnusedFiles(publicIds: (string | null | undefined)[], kind: "image" | "video" = "image") {
  const ids = [...new Set(publicIds.filter((id): id is string => Boolean(id)))]
  if (!ids.length) return
  const [images, orders, media] = await Promise.all([
    db.productImage.findMany({ where: { publicId: { in: ids } }, select: { publicId: true } }),
    db.orderItem.findMany({ where: { imagePublicId: { in: ids } }, select: { imagePublicId: true } }),
    db.media.findMany({ where: { publicId: { in: ids } }, select: { publicId: true } }),
  ])
  const used = new Set([...images.map((i) => i.publicId), ...orders.map((o) => o.imagePublicId), ...media.map((m) => m.publicId)])
  const unused = ids.filter((id) => !used.has(id))
  await Promise.all(
    unused.map((id) =>
      client()
        .uploader.destroy(id, { resource_type: kind, invalidate: true })
        .catch((error: unknown) => console.warn(`[cloudinary] could not delete ${id}:`, (error as Error)?.message ?? error)),
    ),
  )
}
