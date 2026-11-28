import { adminConfigured, currentUser } from "@/lib/admin-auth"

/**
 * Who is signed in: { account } with their role, or 401 with { configured } (whether anyone can sign in at
 * all, for the sign-in page).
 */
export async function GET() {
  const user = await currentUser()
  if (!user) return Response.json({ error: "Please sign in to the admin.", configured: await adminConfigured() }, { status: 401 })
  return Response.json({
    account: { id: user.id, name: user.name, email: user.email, role: user.role, passwordSource: "database", passwordUpdatedAt: user.updatedAt.toISOString() },
  })
}
