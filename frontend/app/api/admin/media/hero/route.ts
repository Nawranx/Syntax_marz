import { denyUnlessAdmin } from "@/lib/admin-auth"
import { fail, failFrom, files, refreshSite } from "@/lib/admin-api"
import { deleteUnusedFiles, uploadFile } from "@/lib/cloudinary"
import { db } from "@/lib/db"

/** Add or replace the home page hero video (multipart form, field "video"), stored on Cloudinary. */
export async function POST(request: Request) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  try {
    const [file] = files(await request.formData(), "video")
    if (!file) return fail("Choose a video file.")
    const uploaded = await uploadFile(file, "video", "videos")
    const previous = await db.media.findMany({ where: { kind: "HERO", deletedAt: null } })
    await db.$transaction([
      db.media.deleteMany({ where: { id: { in: previous.map((m) => m.id) } } }),
      db.media.create({ data: { kind: "HERO", url: uploaded.url, publicId: uploaded.publicId, mimeType: uploaded.mimeType, name: uploaded.name } }),
    ])
    // A replaced video is deleted for good (Delete moves it to the recycle bin instead).
    await deleteUnusedFiles(previous.map((m) => m.publicId), "video")
    refreshSite()
    return Response.json({ media: { src: uploaded.url, type: uploaded.mimeType, name: uploaded.name } })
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
