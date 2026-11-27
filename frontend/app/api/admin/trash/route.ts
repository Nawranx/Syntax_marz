import { denyUnlessAdmin } from "@/lib/admin-auth"
import { failFrom, refreshSite } from "@/lib/admin-api"
import { emptyBin } from "@/lib/trash"

/** Empty the recycle bin: everything in it is deleted for good, with its unused files. */
export async function DELETE() {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  try {
    const deleted = await emptyBin()
    refreshSite()
    return Response.json({ deleted })
  } catch (error) {
    return failFrom(error)
  }
}
