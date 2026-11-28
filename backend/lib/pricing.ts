import { toNumber } from "@/lib/db"
import { roundMoney } from "@/lib/money"

export const MAX_PRICE = 1_000_000
export const MAX_STOCK = 100_000

type Priced = { price: { toString(): string } | null; salePrice: { toString(): string } | null; showPrice: boolean }

/**
 * What a customer pays: the discount price when it is set and lower than the price, otherwise the price.
 * Null when the price is hidden or not set (the watch is then ordered by asking on WhatsApp).
 */
export function sellingPrice(product: Priced) {
  const price = toNumber(product.price)
  if (!product.showPrice || !(price > 0)) return null
  const sale = toNumber(product.salePrice)
  return sale > 0 && sale < price ? sale : price
}

/** "-20%" style discount, or 0 without a valid discount. */
export function discountPercent(product: Priced) {
  const price = toNumber(product.price)
  const sale = toNumber(product.salePrice)
  return product.showPrice && price > 0 && sale > 0 && sale < price ? Math.round(((price - sale) / price) * 100) : 0
}

type Input = { showPrice?: unknown; price?: unknown; salePrice?: unknown; stock?: unknown }

/**
 * Check the pricing fields from the admin: show price (yes/no), price, discount price and stock.
 * Returns the database values, or field errors.
 */
export function parsePricing(input: Input): { data?: { showPrice: boolean; price: number | null; salePrice: number | null; stock: number | null }; errors?: Record<string, string> } {
  const blank = (v: unknown) => v === undefined || v === null || String(v).trim() === ""
  const showPrice = !(input.showPrice === false || input.showPrice === "off" || input.showPrice === "false")
  const price = blank(input.price) ? 0 : Number(input.price)
  const sale = blank(input.salePrice) ? 0 : Number(input.salePrice)
  const stock = blank(input.stock) ? null : Number(input.stock)
  const errors: Record<string, string> = {}
  if (!Number.isFinite(price) || price < 0 || price > MAX_PRICE) errors.price = "Enter a price between 0 and 1,000,000."
  else if (showPrice && !(price > 0)) errors.price = "Enter the price, or turn Show price off."
  if (!Number.isFinite(sale) || sale < 0) errors.salePrice = "Enter a valid discount price."
  else if (sale > 0 && price > 0 && sale >= price) errors.salePrice = "The discount price must be lower than the price."
  if (stock !== null && (!Number.isInteger(stock) || stock < 0 || stock > MAX_STOCK)) errors.stock = "Enter a whole number of watches (0 or more), or leave it empty."
  if (Object.keys(errors).length) return { errors }
  return {
    data: {
      showPrice,
      price: price > 0 ? roundMoney(price) : null,
      salePrice: sale > 0 && price > 0 ? roundMoney(sale) : null,
      stock,
    },
  }
}
