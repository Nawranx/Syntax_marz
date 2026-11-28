import { denyUnlessRoleAdmin } from "@/lib/admin-auth"
import { fail, failFrom, refreshSite } from "@/lib/admin-api"
import { BinError, deleteForever, restore } from "@/lib/trash"

/** `id` is the item's bin key: `<kind>:<record id>`. */
type Context = { params: Promise<{ id: string }> }

/** Restore an item from the recycle bin to where it was. */
export async function POST(_request: Request, { params }: Context) {
  const denied = await denyUnlessRoleAdmin()
  if (denied) return denied
  const { id } = await params
  try {
    const label = await restore(decodeURIComponent(id))
    refreshSite()
    return Response.json({ restored: label })
  } catch (error) {
    if (error instanceof BinError) return fail(error.message, 409)
    return failFrom(error)
  }
}

/** Delete one item from the recycle bin for good, with its unused files. */
export async function DELETE(_request: Request, { params }: Context) {
  const denied = await denyUnlessRoleAdmin()
  if (denied) return denied
  const { id } = await params
  try {
    await deleteForever(decodeURIComponent(id))
    refreshSite()
    return Response.json({ ok: true })
  } catch (error) {
    if (error instanceof BinError) return fail(error.message, 409)
    return failFrom(error)
  }
}
