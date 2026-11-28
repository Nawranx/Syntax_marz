import "server-only"
import { adminFetch, BackendError } from "@/lib/backend"

export type AdminProfile = { id: string; role: "ADMIN" | "STAFF"; name: string; email: string; passwordSource: "env" | "database"; passwordUpdatedAt: string | null }

/** The signed-in admin (checked by the backend), or null with whether an admin account exists at all. */
export async function getAdminSession(): Promise<{ account: AdminProfile | null; configured: boolean }> {
  try {
    const { account } = await adminFetch<{ account: AdminProfile | null }>("/api/admin/session")
    return { account, configured: true }
  } catch (error) {
    if (error instanceof BackendError && error.status === 401) return { account: null, configured: true }
    throw error
  }
}
