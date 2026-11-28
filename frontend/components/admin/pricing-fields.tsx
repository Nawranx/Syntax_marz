"use client"

import { CURRENCY, formatPrice } from "@/lib/money"
import { cn } from "@/lib/utils"
import { Switch } from "./admin-ui"

export type PricingValue = { showPrice: boolean; price: string; salePrice: string; stock: string }

export const pricingFrom = (pricing?: { showPrice: boolean; price: number | null; salePrice: number | null }, stock?: number | null): PricingValue => ({
  showPrice: pricing?.showPrice ?? true,
  price: pricing?.price ? String(pricing.price) : "",
  salePrice: pricing?.salePrice ? String(pricing.salePrice) : "",
  stock: stock === null || stock === undefined ? "" : String(stock),
})

/** Check in the browser (the server checks again). */
export function pricingErrors(v: PricingValue) {
  const errors: Record<string, string> = {}
  const price = Number(v.price || 0)
  const sale = Number(v.salePrice || 0)
  if (!Number.isFinite(price) || price < 0 || price > 1_000_000) errors.price = "Enter a price between 0 and 1,000,000."
  else if (v.showPrice && !(price > 0)) errors.price = "Enter the price, or turn Show price off."
  if (v.salePrice && (!Number.isFinite(sale) || sale <= 0)) errors.salePrice = "Enter a valid discount price."
  else if (sale > 0 && price > 0 && sale >= price) errors.salePrice = "The discount price must be lower than the price."
  if (v.stock && (!Number.isInteger(Number(v.stock)) || Number(v.stock) < 0)) errors.stock = "Enter a whole number, or leave it empty."
  return errors
}

/**
 * Show price (yes / no), price, discount price (shown as "-N%") and stock, with a preview of how the price
 * appears on the site.
 */
export function PricingFields({ value, onChange, errors = {} }: { value: PricingValue; onChange: (v: PricingValue) => void; errors?: Record<string, string> }) {
  const set = (key: keyof PricingValue) => (e: { target: { value: string } }) => onChange({ ...value, [key]: e.target.value })
  const price = Number(value.price || 0)
  const sale = Number(value.salePrice || 0)
  const discount = value.showPrice && price > 0 && sale > 0 && sale < price ? Math.round(((price - sale) / price) * 100) : 0
  const stock = value.stock === "" ? null : Number(value.stock)

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between gap-4 rounded-xl bg-[#fafafa] px-4 py-3 ring-1 ring-grey/40">
        <div>
          <p className="text-sm font-bold">Show price</p>
          <p className="text-xs text-dark-grey">
            {value.showPrice ? "The price shows on the site and the watch can be added to the cart." : "No price is shown: customers tap “Ask for price” on WhatsApp."}
          </p>
        </div>
        <Switch checked={value.showPrice} onChange={(on) => onChange({ ...value, showPrice: on })} label="Show price" />
      </div>

      <div className="grid gap-4 s:grid-cols-3">
        <label className={cn("grid gap-1.5", !value.showPrice && "opacity-50")}>
          <span className="text-sm font-bold">Price ({CURRENCY})</span>
          <input type="number" inputMode="decimal" min="0" step="0.01" value={value.price} onChange={set("price")} disabled={!value.showPrice} className="field" placeholder="e.g. 299" />
          {errors.price && <span className="text-xs text-[#7d1a23]">{errors.price}</span>}
        </label>
        <label className={cn("grid gap-1.5", !value.showPrice && "opacity-50")}>
          <span className="text-sm font-bold">Discount price ({CURRENCY})</span>
          <input type="number" inputMode="decimal" min="0" step="0.01" value={value.salePrice} onChange={set("salePrice")} disabled={!value.showPrice} className="field" placeholder="Optional" />
          {errors.salePrice ? (
            <span className="text-xs text-[#7d1a23]">{errors.salePrice}</span>
          ) : (
            <span className="text-xs text-dark-grey">{discount ? `Shown as -${discount}%` : "Leave empty for no discount"}</span>
          )}
        </label>
        <label className="grid gap-1.5">
          <span className="text-sm font-bold">Stock</span>
          <input type="number" inputMode="numeric" min="0" step="1" value={value.stock} onChange={set("stock")} className="field" placeholder="Not tracked" />
          {errors.stock ? (
            <span className="text-xs text-[#7d1a23]">{errors.stock}</span>
          ) : (
            <span className="text-xs text-dark-grey">{stock === null ? "Empty: not tracked" : stock === 0 ? "Out of stock" : `${stock} in stock`}</span>
          )}
        </label>
      </div>

      {value.showPrice && price > 0 && (
        <p className="flex flex-wrap items-center gap-2 rounded-xl bg-[#fafafa] px-4 py-3 text-sm ring-1 ring-grey/40">
          <span className="text-dark-grey">On the site:</span>
          <span className={cn("font-bold", discount && "text-bordeaux")}>{formatPrice(discount ? sale : price)}</span>
          {discount ? (
            <>
              <s className="text-dark-grey">{formatPrice(price)}</s>
              <span className="rounded-full bg-bordeaux px-2 py-0.5 text-[0.6875rem] font-bold text-white">-{discount}%</span>
            </>
          ) : null}
        </p>
      )}
    </div>
  )
}
