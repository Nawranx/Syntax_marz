import { CODE_MINUTES, CodeError, issueCode } from "@/lib/action-codes"
import { currentUser, denyUnlessRoleAdmin } from "@/lib/admin-auth"
import { fail, failFrom } from "@/lib/admin-api"
import { sendActionCode } from "@/lib/mailer"

/**
 * Step 1 of restoring or deleting for good (admins only): { action: "restore" | "delete", keys }. A 6-digit
 * code goes to the signed-in admin's email, for exactly these items.
 */
export async function POST(request: Request) {
  const denied = await denyUnlessRoleAdmin()
  if (denied) return denied
  try {
    const me = (await currentUser())!
    const { action, keys } = (await request.json().catch(() => ({}))) as { action?: string; keys?: unknown }
    const list = Array.isArray(keys) ? keys.filter((k): k is string => typeof k === "string").slice(0, 500) : []
    if (action !== "restore" && action !== "delete") return fail("Choose restore or delete.")
    if (!list.length) return fail("Select at least one item.")
    const code = await issueCode(me.id, action, list)
    const sent = await sendActionCode(me.email, me.name, action, list.length, code, CODE_MINUTES)
    if (!sent) return fail("We couldn't send the code email right now. Please try again in a moment.", 503)
    return Response.json({ ok: true, email: me.email, minutes: CODE_MINUTES })
  } catch (error) {
    if (error instanceof CodeError) return fail(error.message, error.status)
    return failFrom(error)
  }
}
