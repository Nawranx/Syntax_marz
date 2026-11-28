import { currentUser, denyUnlessRoleAdmin } from "@/lib/admin-auth"
import { fail, failFrom } from "@/lib/admin-api"
import { db } from "@/lib/db"
import { ROLES, toUser } from "@/lib/users"

type Context = { params: Promise<{ id: string }> }

const otherAdmins = (id: string) => db.admin.count({ where: { role: "ADMIN", id: { not: id } } })

/** Edit someone (admins only): { name, role }. Your own role can't be changed, and there is always one admin. */
export async function PATCH(request: Request, { params }: Context) {
  const denied = await denyUnlessRoleAdmin()
  if (denied) return denied
  try {
    const me = (await currentUser())!
    const { id } = await params
    const user = await db.admin.findUnique({ where: { id } })
    if (!user) return fail("User not found.", 404)
    const body = (await request.json().catch(() => ({}))) as { name?: string; role?: string }
    const name = String(body.name ?? "").trim().slice(0, 60)
    const role = ROLES.find((r) => r === body.role) ?? user.role
    if (!name) return Response.json({ error: "Please check the highlighted fields.", errors: { name: "Enter their name." } }, { status: 400 })
    if (role !== user.role) {
      if (user.id === me.id) return fail("You can't change your own role. Ask another admin.", 409)
      if (user.role === "ADMIN" && (await otherAdmins(user.id)) === 0) return fail("There must always be at least one admin.", 409)
    }
    const updated = await db.admin.update({ where: { id }, data: { name, role } })
    return Response.json({ user: toUser(updated, me.id) })
  } catch (error) {
    return failFrom(error)
  }
}

/** Remove someone's access (admins only). You can't remove yourself, and there is always one admin. */
export async function DELETE(_request: Request, { params }: Context) {
  const denied = await denyUnlessRoleAdmin()
  if (denied) return denied
  const me = (await currentUser())!
  const { id } = await params
  const user = await db.admin.findUnique({ where: { id } })
  if (!user) return fail("User not found.", 404)
  if (user.id === me.id) return fail("You can't remove yourself.", 409)
  if (user.role === "ADMIN" && (await otherAdmins(user.id)) === 0) return fail("There must always be at least one admin.", 409)
  await db.admin.delete({ where: { id } })
  return Response.json({ ok: true })
}
