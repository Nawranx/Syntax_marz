import { currentUser } from "@/lib/admin-auth"
import { fail } from "@/lib/admin-api"
import { db } from "@/lib/db"

/** Your recent sign-ins (Settings): time, IP, device, browser and location. */
export async function GET() {
  const user = await currentUser()
  if (!user) return fail("Please sign in to the admin.", 401)
  const events = await db.loginEvent.findMany({ where: { adminId: user.id }, orderBy: { createdAt: "desc" }, take: 10 })
  return Response.json({
    signIns: events.map((e) => ({
      id: e.id,
      at: e.createdAt.toISOString(),
      ip: e.ip,
      device: e.device,
      browser: e.browser,
      place: e.place,
      latitude: e.latitude,
      longitude: e.longitude,
    })),
  })
}
