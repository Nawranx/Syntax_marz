import "server-only"
import { cookies } from "next/headers"

/**
 * The separate backend (the backend/ folder: Prisma + Neon, Cloudinary, Gmail). Server code here calls it
 * directly at BACKEND_URL; browsers call /api on this site, which next.config.ts forwards to it.
 */
export const BACKEND_URL = (process.env.BACKEND_URL?.trim() || "http://localhost:4000").replace(/\/+$/, "")

/** Cache tag of everything the shop shows; the backend asks /api/revalidate to refresh it after changes. */
export const SHOP_TAG = "shop"

export class BackendError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

async function request<T>(path: string, init: RequestInit & { next?: { tags?: string[]; revalidate?: number } }): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${BACKEND_URL}${path}`, init)
  } catch {
    throw new BackendError(`The backend is not reachable at ${BACKEND_URL}. Is it running?`, 503)
  }
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new BackendError(body.error || `Backend error ${response.status}`, response.status)
  return body as T
}

/** Public shop data, cached until the backend says it changed (and at most an hour). */
export function shopFetch<T>(path: string) {
  return request<T>(path, { next: { tags: [SHOP_TAG], revalidate: 3600 } })
}

/** Fresh public data (admin pages). */
export function freshFetch<T>(path: string) {
  return request<T>(path, { cache: "no-store" })
}

/** Admin data, sent with this visitor's admin session cookie (never cached). */
export async function adminFetch<T>(path: string) {
  const cookie = (await cookies()).toString()
  return request<T>(path, { cache: "no-store", headers: { cookie } })
}
