import { denyUnlessAdmin } from "@/lib/admin-auth"
import { failFrom, refreshSite } from "@/lib/admin-api"
import { deleteUnusedFiles, verifyUpload } from "@/lib/cloudinary"
import { db } from "@/lib/db"

/**
 * Add or replace the home page hero video: { publicId, name } of a video the browser uploaded straight to
 * Cloudinary (checked there before it is saved).
 */
export async function POST(request: Request) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  try {
    const { publicId = "", name = "" } = (await request.json().catch(() => ({}))) as { publicId?: string; name?: string }
    const video = await verifyUpload(publicId, "video", name)
    const previous = await db.media.findMany({ where: { kind: "HERO", deletedAt: null } })
    await db.$transaction([
      db.media.deleteMany({ where: { id: { in: previous.map((m) => m.id) } } }),
      db.media.create({ data: { kind: "HERO", url: video.url, publicId: video.publicId, mimeType: video.mimeType, name: video.name } }),
    ])
    // A replaced video is deleted for good (Delete moves it to the recycle bin instead).
    await deleteUnusedFiles(previous.map((m) => m.publicId), "video")
    refreshSite()
    return Response.json({ media: { src: video.url, type: video.mimeType, name: video.name } })
  } catch (error) {
    return failFrom(error)
  }
}

/** Move the hero video to the recycle bin (the hero shows the featured watch's photo again). */
export async function DELETE() {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  await db.media.updateMany({ where: { kind: "HERO", deletedAt: null }, data: { deletedAt: new Date() } })
  refreshSite()
  return Response.json({ ok: true })
}
