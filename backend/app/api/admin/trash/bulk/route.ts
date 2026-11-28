import { CodeError, useCode } from "@/lib/action-codes"
import { currentUser, denyUnlessRoleAdmin } from "@/lib/admin-auth"
import { fail, failFrom, refreshSite } from "@/lib/admin-api"
import { BinError, deleteForever, restore } from "@/lib/trash"

/**
 * Step 2 (admins only): { action: "restore" | "delete", keys, code }. With the emailed code, every selected
 * item is restored or deleted for good. Returns how many succeeded and why any could not be done.
 */
export async function POST(request: Request) {
  const denied = await denyUnlessRoleAdmin()
  if (denied) return denied
  try {
    const me = (await currentUser())!
    const { action, keys, code = "" } = (await request.json().catch(() => ({}))) as { action?: string; keys?: unknown; code?: string }
    const list = Array.isArray(keys) ? [...new Set(keys.filter((k): k is string => typeof k === "string"))].slice(0, 500) : []
    if (action !== "restore" && action !== "delete") return fail("Choose restore or delete.")
    if (!list.length) return fail("Select at least one item.")
    await useCode(me.id, action, list, String(code))

    // Deleting: products before collections, so a collection can go once its products are gone.
    const ordered = action === "delete" ? [...list.filter((k) => !k.startsWith("collection:")), ...list.filter((k) => k.startsWith("collection:"))] : list
    let done = 0
    const failed: { key: string; error: string }[] = []
    for (const key of ordered) {
      try {
        if (action === "restore") await restore(key)
        else await deleteForever(key)
        done++
      } catch (error) {
        if (!(error instanceof BinError)) throw error
        failed.push({ key, error: error.message })
      }
    }
    if (done) refreshSite()
    return Response.json({ done, failed })
  } catch (error) {
    if (error instanceof CodeError) return Response.json({ error: error.message, errors: { code: error.message } }, { status: error.status })
    return failFrom(error)
  }
}
