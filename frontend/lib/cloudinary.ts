import "server-only"
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary"
import { cloudinarySettings } from "@/lib/backend-env"
import { db } from "@/lib/db"

/**
 * Product photos and admin videos are stored on Cloudinary and served from its CDN. The API secret stays on
 * the server; the database keeps each file's URL and public id.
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

function upload(buffer: Buffer, options: Record<string, unknown>) {
  return new Promise<UploadApiResponse>((resolve, reject) => {
    client()
      .uploader.upload_stream(options, (error, result) => (error || !result ? reject(error ?? new Error("Upload failed")) : resolve(result)))
      .end(buffer)
  })
}

/** Check a file's type and size before uploading. */
export function checkFile(file: File, kind: "image" | "video") {
  const types = kind === "image" ? IMAGE_TYPES : VIDEO_TYPES
  const max = kind === "image" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES
  if (!types.includes(file.type))
    throw new UploadError(kind === "image" ? `${file.name}: use a JPG, PNG, WebP or AVIF photo.` : `${file.name}: use an MP4, WebM or MOV video.`)
  if (file.size > max) throw new UploadError(`${file.name} is larger than ${Math.round(max / 1024 / 1024)} MB.`)
  if (file.size === 0) throw new UploadError(`${file.name} is empty.`)
}

/** Upload a photo or video from the admin (checked first). */
export async function uploadFile(file: File, kind: "image" | "video", folder: "products" | "videos"): Promise<Uploaded> {
  checkFile(file, kind)
  try {
    const result = await upload(Buffer.from(await file.arrayBuffer()), {
      folder: `${FOLDER}/${folder}`,
      resource_type: kind,
      unique_filename: true,
      overwrite: false,
    })
    return { url: result.secure_url, publicId: result.public_id, width: result.width, height: result.height, mimeType: file.type, name: file.name }
  } catch (error) {
    const message = (error as { message?: string })?.message
    throw new UploadError(`Could not upload ${file.name}${message ? `: ${message}` : "."}`)
  }
}

/** Upload a local file under a fixed public id (used by the seed for the built-in photos). */
export async function uploadBuffer(buffer: Buffer, publicId: string, kind: "image" | "video" = "image") {
  const result = await upload(buffer, { public_id: `${FOLDER}/${publicId}`, resource_type: kind, overwrite: true })
  return { url: result.secure_url, publicId: result.public_id, width: result.width, height: result.height }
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
