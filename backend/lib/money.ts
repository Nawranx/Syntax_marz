/** Shop currency symbol, from CURRENCY in .env (Malaysian ringgit by default). */
export const CURRENCY = (process.env.CURRENCY || process.env.NEXT_PUBLIC_CURRENCY)?.trim() || "RM"

/** RM50, RM49.90, RM1,250. */
export function formatPrice(amount: number) {
  const whole = Number.isInteger(amount)
  return `${CURRENCY}${amount.toLocaleString("en-MY", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`
}

/** Round to cents, avoiding floating point leftovers (0.1 + 0.2). */
export function roundMoney(amount: number) {
  return Math.round(amount * 100) / 100
}
