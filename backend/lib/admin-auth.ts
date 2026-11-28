import { createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"
import { db } from "@/lib/db"
import type { Admin, AdminRole } from "@/lib/generated/prisma/client"

/**
 * Dashboard sign-in. Each person is a row of the Admin table with a role: ADMIN (everything) or STAFF
 * (everything except Users, and restoring or deleting for good in the recycle bin). Passwords are stored
 * only as scrypt hashes. The session cookie holds the person's id and an HMAC keyed by their password hash,
 * so changing someone's password signs only that person out everywhere.
 *
 * Before anyone exists in the table, ADMIN_EMAIL / ADMIN_PASSWORD (.env.local) sign in and create the first
 * admin; `bun run db:seed` does the same.
 */

const COOKIE = "marz_admin"
const MAX_AGE = 60 * 60 * 12 // 12 hours

export type Role = AdminRole
export type SessionUser = Pick<Admin, "id" | "name" | "email" | "role" | "updatedAt">

function same(a: string, b: string) {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

export function hashPassword(password: string, salt = randomBytes(16).toString("hex")) {
  return { salt, passwordHash: scryptSync(password, salt, 64).toString("hex") }
}

export function passwordMatches(user: Pick<Admin, "passwordHash" | "salt">, password: string) {
  return same(hashPassword(password, user.salt).passwordHash, user.passwordHash)
}

/** A readable random password: 3 groups of 4 letters and digits (no look-alikes such as 0/O, 1/l). */
export function generatePassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"
  const group = () => Array.from({ length: 4 }, () => chars[randomInt(chars.length)]).join("")
  return `${group()}-${group()}-${group()}`
}

export const nameFrom = (email: string) => {
  const local = email.split("@")[0] ?? ""
  return local ? local[0].toUpperCase() + local.slice(1) : "Admin"
}

function token(user: Pick<Admin, "id" | "email" | "passwordHash">) {
  const signature = createHmac("sha256", user.passwordHash).update(`marz-admin-session:${user.id}:${user.email}`).digest("hex")
  return `${user.id}.${signature}`
}

/** Whether anyone can sign in at all (someone in the table, or the .env admin to create the first one). */
export async function adminConfigured() {
  return (await db.admin.count()) > 0 || Boolean(process.env.ADMIN_EMAIL?.trim() && process.env.ADMIN_PASSWORD?.trim())
}

/**
 * Check an email and password. Returns the person, or null. With an empty Admin table, the .env admin
 * signs in and becomes the first admin.
 */
export async function checkCredentials(inputEmail: string, inputPassword: string) {
  const email = inputEmail.trim().toLowerCase()
  const user = await db.admin.findUnique({ where: { email } })
  if (user) return passwordMatches(user, inputPassword) ? user : null
  // Same work for an unknown email as for a wrong password (no hint about which emails exist).
  hashPassword(inputPassword)
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? ""
  const envPassword = process.env.ADMIN_PASSWORD?.trim() ?? ""
  if (envEmail && envPassword && email === envEmail && same(inputPassword, envPassword) && (await db.admin.count()) === 0) {
    return db.admin.create({ data: { name: process.env.ADMIN_NAME?.trim() || nameFrom(email), email, role: "ADMIN", ...hashPassword(envPassword) } })
  }
  return null
}

/** The signed-in person, or null. */
export async function currentUser(): Promise<SessionUser | null> {
  const value = (await cookies()).get(COOKIE)?.value ?? ""
  const id = value.split(".")[0]
  if (!id) return null
  const user = await db.admin.findUnique({ where: { id } })
  if (!user || !same(value, token(user))) return null
  return { id: user.id, name: user.name, email: user.email, role: user.role, updatedAt: user.updatedAt }
}

/** Sign this browser in as `user` (again after their email or password changed, to stay signed in). */
export async function startSession(user: Pick<Admin, "id" | "email" | "passwordHash">) {
  ;(await cookies()).set(COOKIE, token(user), {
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

const unauthorized = () => Response.json({ error: "Please sign in to the admin." }, { status: 401 })
const forbidden = () => Response.json({ error: "Only an admin can do this." }, { status: 403 })

/** For route handlers anyone signed in may use (admin or staff): a 401 response, or null. */
export async function denyUnlessAdmin() {
  return (await currentUser()) ? null : unauthorized()
}

/** For route handlers only the ADMIN role may use: a 401 / 403 response, or null. */
export async function denyUnlessRoleAdmin() {
  const user = await currentUser()
  if (!user) return unauthorized()
  return user.role === "ADMIN" ? null : forbidden()
}
