import { denyUnlessAdmin } from "@/lib/admin-auth"
import { fail, failFrom } from "@/lib/admin-api"
import { signUpload } from "@/lib/cloudinary"

/** A signature for one direct upload to Cloudinary: { kind: "image" | "video" }. Admin only. */
export async function POST(request: Request) {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  const { kind } = (await request.json().catch(() => ({}))) as { kind?: string }
  if (kind !== "image" && kind !== "video") return fail("Unknown upload type.")
  try {
    return Response.json(signUpload(kind))
  } catch (error) {
    return failFrom(error)
  }
}
