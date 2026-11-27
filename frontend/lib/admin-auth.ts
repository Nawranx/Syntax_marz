import "server-only"
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"
import { db } from "@/lib/db"

const COOKIE = "marz_admin"
const MAX_AGE = 60 * 60 * 12 // 12 hours

/**
 * The admin account, from the Admin table (the password only as a scrypt hash). The seed creates it from
 * ADMIN_EMAIL / ADMIN_PASSWORD in .env, and Settings changes it. Until it exists, those .env values are used.
 */
type Account = {
  /** Admin row id (none while the .env account is used). */
  id?: string
  name: string
  email: string
  /** Secret the session cookie is signed with: changes whenever the password changes (signing everyone out). */
  secret: string
  /** Where the password comes from. */
  passwordSource: "env" | "database"
  passwordUpdatedAt: string | null
  check: (password: string) => boolean
}

function same(a: string, b: string) {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

export function hashPassword(password: string, salt = randomBytes(16).toString("hex")) {
  return { salt, passwordHash: scryptSync(password, salt, 64).toString("hex") }
}

const nameFrom = (email: string) => {
  const local = email.split("@")[0] ?? ""
  return local ? local[0].toUpperCase() + local.slice(1) : "Admin"
}

export async function adminAccount(): Promise<Account | null> {
  const saved = await db.admin.findFirst({ orderBy: { createdAt: "asc" } })
  const email = (saved?.email || process.env.ADMIN_EMAIL || "").trim().toLowerCase()
  const name = saved?.name || process.env.ADMIN_NAME?.trim() || nameFrom(email)
  if (!email) return null

  if (saved) {
    const { passwordHash, salt } = saved
    return {
      id: saved.id,
      name,
      email,
      secret: passwordHash,
      passwordSource: "database",
      passwordUpdatedAt: saved.updatedAt.toISOString(),
      check: (password) => same(hashPassword(password, salt).passwordHash, passwordHash),
    }
  }
  const envPassword = process.env.ADMIN_PASSWORD?.trim() || ""
  if (!envPassword) return null
  return { name, email, secret: envPassword, passwordSource: "env", passwordUpdatedAt: null, check: (password) => same(password, envPassword) }
}

/** Session value stored in the cookie: an HMAC keyed by the password (or its hash), so neither is stored. */
function token(account: Account) {
  return createHmac("sha256", account.secret).update(`marz-admin-session:${account.email}`).digest("hex")
}

export async function adminConfigured() {
  return (await adminAccount()) !== null
}

export async function credentialsMatch(inputEmail: string, inputPassword: string) {
  const account = await adminAccount()
  if (!account) return false
  // Check both, always, so a wrong email takes as long as a wrong password.
  const emailOk = same(inputEmail.trim().toLowerCase(), account.email)
  const passwordOk = account.check(inputPassword)
  return emailOk && passwordOk
}

export async function isAdmin() {
  const account = await adminAccount()
  if (!account) return false
  const value = (await cookies()).get(COOKIE)?.value ?? ""
  return same(value, token(account))
}

/** Sign in (or re-sign after the email or password changed, so this browser stays signed in). */
export async function startSession() {
  const account = await adminAccount()
  if (!account) return
  ;(await cookies()).set(COOKIE, token(account), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  })
}

export async function endSession() {
  ;(await cookies()).delete(COOKIE)
}

/** For admin route handlers: a 401 response when not signed in, otherwise null. */
export async function denyUnlessAdmin() {
  return (await isAdmin()) ? null : Response.json({ error: "Please sign in to the admin." }, { status: 401 })
}
