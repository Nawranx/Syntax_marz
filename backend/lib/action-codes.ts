import { randomInt, timingSafeEqual } from "node:crypto"
import { db } from "@/lib/db"
import { hashCode } from "@/lib/reset-code"

/**
 * Codes that confirm a recycle bin action: the admin asks, a 6-digit code goes to their own email, and the
 * action runs only with that code. A code is tied to the admin, the action and the exact items, works once,
 * for CODE_MINUTES, with MAX_ATTEMPTS wrong tries.
 */
export const CODE_MINUTES = 10
const MAX_ATTEMPTS = 5
const WAIT_SECONDS = 30

export type BinAction = "restore" | "delete"

const targetOf = (keys: string[]) => [...new Set(keys)].sort().join(",")
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

export class CodeError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message)
  }
}

/** A new code for this admin, action and items (earlier unused codes stop working). */
export async function issueCode(adminId: string, action: BinAction, keys: string[]) {
  const recent = await db.actionCode.findFirst({ where: { adminId, createdAt: { gt: new Date(Date.now() - WAIT_SECONDS * 1000) } } })
  if (recent) throw new CodeError("A code was just sent. Check your inbox, or wait a few seconds to ask for another.", 429)
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0")
  await db.actionCode.updateMany({ where: { adminId, usedAt: null }, data: { usedAt: new Date() } })
  await db.actionCode.create({ data: { adminId, action, target: targetOf(keys), codeHash: hashCode(code), expiresAt: new Date(Date.now() + CODE_MINUTES * 60_000) } })
  return code
}

/** Check (and use up) a code; throws CodeError with a clear message when it doesn't fit. */
export async function useCode(adminId: string, action: BinAction, keys: string[], code: string) {
  const digits = code.replace(/\D/g, "")
  const row = await db.actionCode.findFirst({ where: { adminId, usedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } })
  if (!row || row.attempts >= MAX_ATTEMPTS) throw new CodeError("This code has expired. Ask for a new one.")
  if (row.action !== action || row.target !== targetOf(keys)) throw new CodeError("This code was sent for a different selection. Ask for a new one.")
  if (digits.length !== 6 || !same(hashCode(digits), row.codeHash)) {
    await db.actionCode.update({ where: { id: row.id }, data: { attempts: { increment: 1 } } })
    await new Promise((r) => setTimeout(r, 500))
    const left = MAX_ATTEMPTS - row.attempts - 1
    throw new CodeError(left > 0 ? `That code isn't right. ${left} ${left === 1 ? "try" : "tries"} left.` : "Too many tries. Ask for a new code.")
  }
  await db.actionCode.update({ where: { id: row.id }, data: { usedAt: new Date() } })
}
