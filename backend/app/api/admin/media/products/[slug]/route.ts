import { denyUnlessAdmin } from "@/lib/admin-auth"
import { fail, failFrom, refreshSite } from "@/lib/admin-api"
import { deleteUnusedFiles, verifyUpload } from "@/lib/cloudinary"
import { db } from "@/lib/db"

type Context = { params: Promise<{ slug: string }> }

const findProduct = (slug: string) => db.product.findFirst({ where: { slug, deletedAt: null }, select: { id: true } })

/**
 * Add or replace a product's video: { publicId, name } of a video the browser uploaded straight to
 * Cloudinary (checked there before it is saved).
 */
export async function POST(request: Request, { params }: Context) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const { slug } = await params
  try {
    const product = await findProduct(slug)
    if (!product) return fail("Unknown product.", 404)
    const { publicId = "", name = "" } = (await request.json().catch(() => ({}))) as { publicId?: string; name?: string }
    const uploaded = await verifyUpload(publicId, "video", name)
    const previous = await db.media.findMany({ where: { kind: "PRODUCT", productId: product.id, deletedAt: null } })
    await db.$transaction([
      db.media.deleteMany({ where: { id: { in: previous.map((m) => m.id) } } }),
      db.media.create({
        data: { kind: "PRODUCT", productId: product.id, url: uploaded.url, publicId: uploaded.publicId, mimeType: uploaded.mimeType, name: uploaded.name },
      }),
      db.product.update({ where: { id: product.id }, data: { videoMode: "CUSTOM" } }),
    ])
    await deleteUnusedFiles(previous.map((m) => m.publicId), "video")
    refreshSite()
    return Response.json({ media: { src: uploaded.url, type: uploaded.mimeType, name: uploaded.name } })
  } catch (error) {
    return failFrom(error)
  }
}

/**
 * Remove a product's video: an uploaded one goes to the recycle bin. ?reset=1 goes back to the default
 * (real footage or the generated film); otherwise the product page shows no video, only the photo film.
 */
export async function DELETE(request: Request, { params }: Context) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const { slug } = await params
  const product = await findProduct(slug)
  if (!product) return fail("Unknown product.", 404)
  const reset = new URL(request.url).searchParams.get("reset") === "1"
  await db.$transaction([
    db.media.updateMany({ where: { kind: "PRODUCT", productId: product.id, deletedAt: null }, data: { deletedAt: new Date() } }),
    db.product.update({ where: { id: product.id }, data: { videoMode: reset ? "DEFAULT" : "OFF" } }),
  ])
  refreshSite()
  return Response.json({ ok: true })
}
