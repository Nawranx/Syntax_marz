import { createHash } from "node:crypto"
import { db } from "@/lib/db"
import { sendPasswordWarning } from "@/lib/mailer"

/** At most one "please change your password" email per this many days. */
const EMAIL_EVERY_DAYS = 7

const COMMON = new Set([
  "password", "password1", "password123", "admin", "admin123", "admin1234", "administrator", "12345678", "123456789", "1234567890",
  "qwerty", "qwerty123", "qwertyuiop", "abc123", "abcd1234", "letmein", "welcome", "welcome1", "iloveyou", "11111111", "00000000",
  "marz", "marz123", "marz1234", "watches", "srilanka", "colombo",
])

/** Weak: shorter than 10 characters, fewer than 3 kinds of characters, or a well-known password. */
export function isWeak(password: string) {
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(password)).length
  return password.length < 10 || kinds < 3 || COMMON.has(password.toLowerCase())
}

/**
 * Leaked: found in a known data breach, checked with the free Have I Been Pwned "Pwned Passwords" service.
 * Only the first 5 characters of the password's SHA-1 hash leave the server (k-anonymity); the password
 * itself never does. Null when the service can't be reached.
 */
export async function isLeaked(password: string): Promise<boolean | null> {
  const hash = createHash("sha1").update(password).digest("hex").toUpperCase()
  try {
    const response = await fetch(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`, {
      headers: { "Add-Padding": "true", "User-Agent": "Marz-dashboard" },
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    })
    if (!response.ok) return null
    const suffix = hash.slice(5)
    return (await response.text()).split("\n").some((line) => {
      const [rest, count] = line.trim().split(":")
      return rest === suffix && Number(count) > 0
    })
  } catch {
    return null
  }
}

/**
 * Check a password (at sign-in or after a change) and remember the result. After a sign-in with a weak or
 * leaked password the person gets one warning email a week until it changes. Returns the warnings to show.
 */
export async function checkPassword(user: { id: string; name: string; email: string; securityEmailAt?: Date | null }, password: string, { afterChange = false } = {}) {
  const weak = isWeak(password)
  const leaked = (await isLeaked(password)) === true
  const due = !user.securityEmailAt || Date.now() - user.securityEmailAt.getTime() > EMAIL_EVERY_DAYS * 86_400_000
  const email = !afterChange && (weak || leaked) && due
  // The week is counted from an email that actually went out.
  const sent = email ? await sendPasswordWarning(user.email, user.name, { weak, leaked }).catch(() => false) : false
  await db.admin.update({
    where: { id: user.id },
    data: { passwordWeak: weak, passwordLeaked: leaked, ...(afterChange ? { securityEmailAt: null } : sent ? { securityEmailAt: new Date() } : {}) },
  })
  return { weak, leaked }
}
