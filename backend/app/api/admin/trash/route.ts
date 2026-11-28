import { denyUnlessAdmin, denyUnlessRoleAdmin } from "@/lib/admin-auth"
import { failFrom, refreshSite } from "@/lib/admin-api"
import { binItems, emptyBin, purgeExpired, TRASH_DAYS } from "@/lib/trash"

/** What is in the recycle bin (anyone signed in may look; items older than TRASH_DAYS are deleted for good first). */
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

/** Empty the recycle bin (admins only): everything in it is deleted for good, with its unused files. */
export async function DELETE() {
  const denied = await denyUnlessRoleAdmin()
  if (denied) return denied
  try {
    const deleted = await emptyBin()
    refreshSite()
    return Response.json({ deleted })
  } catch (error) {
    return failFrom(error)
  }
}
