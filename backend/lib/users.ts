import type { Admin } from "@/lib/generated/prisma/client"

/** A dashboard user as the Users page shows it (never the password hash). */
export function toUser(user: Admin, meId: string) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isYou: user.id === meId,
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
  }
}

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const ROLES = ["ADMIN", "STAFF"] as const
