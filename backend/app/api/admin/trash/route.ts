import { denyUnlessAdmin } from "@/lib/admin-auth"
import { failFrom, refreshSite } from "@/lib/admin-api"
import { binItems, purgeExpired, TRASH_DAYS } from "@/lib/trash"

/**
 * What is in the recycle bin (anyone signed in may look; items older than TRASH_DAYS are deleted for good
 * first). Restoring and deleting for good go through /api/admin/trash/code and /api/admin/trash/bulk
 * (admins only, confirmed with an emailed code).
 */
export async function GET() {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  try {
    if (await purgeExpired()) refreshSite()
    return Response.json({ items: await binItems(), days: TRASH_DAYS })
  } catch (error) {
    return failFrom(error)
  }
}
