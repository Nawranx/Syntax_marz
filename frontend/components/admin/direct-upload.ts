"use client"

/** A file uploaded to Cloudinary, sent to the admin API to be checked and saved. */
export type DirectUpload = { publicId: string; name: string }

const TYPES = {
  image: ["image/jpeg", "image/png", "image/webp", "image/avif"],
  video: ["video/mp4", "video/webm", "video/quicktime"],
}

/**
 * Upload a file from the admin's browser straight to Cloudinary, with a signature from the server (the API
 * secret never reaches the browser). `onProgress` gets 0–100.
 */
export async function uploadDirect(file: File, kind: "image" | "video", onProgress?: (percent: number) => void): Promise<DirectUpload> {
  if (!TYPES[kind].includes(file.type))
    throw new Error(kind === "image" ? `${file.name}: use a JPG, PNG, WebP or AVIF photo.` : `${file.name}: use an MP4, WebM or MOV video.`)

  const signResponse = await fetch("/api/admin/uploads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind }),
  })
  const sign = await signResponse.json().catch(() => ({}))
  if (!signResponse.ok) throw new Error(sign.error || "Could not start the upload.")
  if (file.size > sign.maxBytes) throw new Error(`${file.name} is larger than ${Math.round(sign.maxBytes / 1024 / 1024)} MB.`)

  const data = new FormData()
  data.append("file", file)
  data.append("api_key", sign.apiKey)
  data.append("timestamp", String(sign.timestamp))
  data.append("folder", sign.folder)
  data.append("signature", sign.signature)

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${sign.cloudName}/${sign.resourceType}/upload`)
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100))
    xhr.onload = () => {
      try {
        const body = JSON.parse(xhr.responseText)
        if (xhr.status >= 200 && xhr.status < 300 && body.public_id) resolve({ publicId: body.public_id, name: file.name })
        else reject(new Error(`Could not upload ${file.name}${body.error?.message ? `: ${body.error.message}` : "."}`))
      } catch {
        reject(new Error(`Could not upload ${file.name}.`))
      }
    }
    xhr.onerror = () => reject(new Error(`Could not upload ${file.name}. Check your connection and try again.`))
    xhr.send(data)
  })
}
