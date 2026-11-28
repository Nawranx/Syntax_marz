import { denyUnlessAdmin } from "@/lib/admin-auth"
import { failFrom } from "@/lib/admin-api"
import { db } from "@/lib/db"

/** Messages from the Get in touch page, newest first (recycle bin left out). */
export async function GET() {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  try {
    const rows = await db.message.findMany({ where: { deletedAt: null }, orderBy: { createdAt: "desc" } })
    return Response.json({
      messages: rows.map((m) => ({ id: m.id, name: m.name, email: m.email, message: m.message, read: m.read, createdAt: m.createdAt.toISOString() })),
    })
  } catch (error) {
    return failFrom(error)
  }
}
