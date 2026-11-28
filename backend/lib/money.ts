/** Shop currency, from CURRENCY in .env: Sri Lankan rupees ("Rs") by default. */
export const CURRENCY = (process.env.CURRENCY || process.env.NEXT_PUBLIC_CURRENCY)?.trim() || "Rs"

/** Rs 2,500 · Rs 2,499.50 · Rs 125,000 (Sri Lankan style, a space after a letter symbol). */
export function formatPrice(amount: number) {
  const whole = Number.isInteger(amount)
  const number = amount.toLocaleString("en-LK", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })
  return /[A-Za-z.]$/.test(CURRENCY) ? `${CURRENCY} ${number}` : `${CURRENCY}${number}`
}

/** Round to cents, avoiding floating point leftovers (0.1 + 0.2). */
export function roundMoney(amount: number) {
  return Math.round(amount * 100) / 100
}
