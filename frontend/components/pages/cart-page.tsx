"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowLeft, Minus, Plus, Trash2 } from "lucide-react"
import { CheckoutModal } from "@/components/cart/checkout-modal"
import { BrandIcon } from "@/components/icons/brand-icon"
import { useCatalog } from "@/components/providers/catalog"
import { MAX_QUANTITY, useCart, useCartLines } from "@/lib/cart"
import { formatPrice } from "@/lib/money"
import { localPath, ROUTES } from "@/lib/site"
import { watchPath } from "@/lib/watches"

/**
 * Shopping cart: each watch with its photo, colour, price, quantity (+ / −), subtotal and remove, then the item
 * count and total, Continue Shopping and Checkout (which opens the checkout pop-up).
 */
export function CartPage() {
  const catalog = useCatalog()
  const cart = useCart()
  const { lines, total, count } = useCartLines(catalog, cart.items)
  const [checkout, setCheckout] = useState(false)
  const collection = localPath(ROUTES.collection)

  return (
    <main id="main" className="full-grid bg-white px-[8vw] py-[clamp(2.5rem,7vw,4.5rem)]">
      <div className="col-[main]">
        <p className="surtitle70 mb-2 flex items-center gap-2 text-kicker [&_svg]:size-4">
          <BrandIcon type="bag" />
          Your selection
        </p>
        <h1 className="headline50 mb-8">Your cart</h1>

        {!cart.ready ? (
          <div aria-busy className="grid gap-4 l:grid-cols-[minmax(0,1fr)_24rem]">
            <div className="h-48 animate-pulse rounded-2xl bg-surface ring-1 ring-grey/40" />
            <div className="h-64 animate-pulse rounded-2xl bg-surface ring-1 ring-grey/40" />
          </div>
        ) : lines.length === 0 ? (
          <div className="grid justify-items-center gap-4 rounded-2xl bg-surface px-6 py-16 text-center ring-1 ring-grey/40 max-xs:px-3">
            <span className="grid size-16 place-items-center rounded-full bg-white text-bordeaux ring-1 ring-grey/40 [&_svg]:size-7">
              <BrandIcon type="bag" />
            </span>
            <p className="font-[family-name:var(--font-display)] text-2xl">Your cart is empty</p>
            <p className="max-w-sm text-sm text-dark-grey">Browse the collection and add the watches you like. They stay here while you keep shopping.</p>
            {/* The smallest phones (320px): a little less padding and letter spacing so the button fits the screen. */}
            <Link href={collection} className="btn btn-filled btn-dark text-sm max-xs:tracking-[0.04em] max-xs:[--padding:0.875rem]">
              Discover the collection
            </Link>
          </div>
        ) : (
          <div className="grid items-start gap-8 l:grid-cols-[minmax(0,1fr)_22rem]">
            <ul className="divide-y divide-grey/40 overflow-hidden rounded-2xl bg-white ring-1 ring-grey/40">
              {lines.map((line) => {
                const href = localPath(watchPath(line.slug))
                return (
                  <li key={`${line.slug}:${line.colour}`} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-4 p-4 s:grid-cols-[7rem_minmax(0,1fr)] m:p-5">
                    <Link href={href} className="block overflow-hidden rounded-xl bg-surface">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={line.image} alt={`${line.watch.name}, ${line.colourName}`} className="product-photo aspect-square w-full object-contain p-2 transition-transform duration-500 hover:scale-105" />
                    </Link>
                    <div className="grid min-w-0 gap-3 m:grid-cols-[minmax(0,1fr)_auto_auto] m:items-center m:gap-6">
                      <div className="min-w-0">
                        <p className="text-[0.6875rem] font-bold tracking-[0.1em] text-kicker uppercase">{line.watch.kicker}</p>
                        <Link href={href} className="font-[family-name:var(--font-display)] text-xl leading-tight hover:underline">
                          {line.watch.name}
                        </Link>
                        <p className="text-xs text-dark-grey">{line.colourName}</p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm">
                          <span className="font-bold">{formatPrice(line.unitPrice)}</span>
                          {line.watch.originalPrice ? <s className="text-xs text-dark-grey">{formatPrice(line.watch.originalPrice)}</s> : null}
                          {line.watch.discountPercent ? <span className="rounded-full bg-bordeaux px-1.5 text-[0.625rem] font-bold text-white">-{line.watch.discountPercent}%</span> : null}
                        </p>
                        {line.watch.stock === 0 ? (
                          <p className="mt-1 text-xs font-bold text-[#a3242f]">Out of stock: please remove it to check out.</p>
                        ) : line.watch.stock != null && line.quantity > line.watch.stock ? (
                          <p className="mt-1 text-xs font-bold text-[#a3242f]">Only {line.watch.stock} left: please lower the quantity.</p>
                        ) : null}
                      </div>

                      <div role="group" aria-label={`Quantity of ${line.watch.name}`} className="flex h-10 w-fit items-center rounded-full bg-white ring-1 ring-grey/60">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          disabled={line.quantity <= 1}
                          onClick={() => cart.setQuantity(line.slug, line.colour, line.quantity - 1)}
                          className="grid size-10 place-items-center rounded-full text-bordeaux transition-colors hover:bg-another-light-grey disabled:opacity-35 [&_svg]:size-4"
                        >
                          <Minus strokeWidth={1.75} />
                        </button>
                        <output aria-live="polite" className="w-8 text-center text-sm font-bold tabular-nums">
                          {line.quantity}
                        </output>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          disabled={line.quantity >= Math.min(MAX_QUANTITY, line.watch.stock ?? MAX_QUANTITY)}
                          onClick={() => cart.setQuantity(line.slug, line.colour, line.quantity + 1)}
                          className="grid size-10 place-items-center rounded-full text-bordeaux transition-colors hover:bg-another-light-grey disabled:opacity-35 [&_svg]:size-4"
                        >
                          <Plus strokeWidth={1.75} />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-4 m:flex-col m:items-end m:gap-1">
                        <span className="text-xs text-dark-grey m:order-2">Subtotal</span>
                        <span className="text-base font-bold tabular-nums m:order-1">{formatPrice(line.subtotal)}</span>
                        <button
                          type="button"
                          onClick={() => cart.remove(line.slug, line.colour)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8f1f2a] underline-offset-4 hover:underline m:order-3 [&_svg]:size-3.5"
                        >
                          <Trash2 strokeWidth={1.75} />
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>

            <aside className="grid gap-4 rounded-2xl bg-surface p-5 ring-1 ring-grey/40 l:sticky l:top-[calc(var(--nav-main-bar-height)+1.5rem)]">
              <h2 className="font-[family-name:var(--font-display)] text-2xl">Order summary</h2>
              <dl className="grid gap-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-dark-grey">Items</dt>
                  <dd className="font-bold tabular-nums">{count}</dd>
                </div>
                {lines.map((line) => (
                  <div key={`${line.slug}:${line.colour}`} className="flex justify-between gap-3 text-xs text-dark-grey">
                    <dt className="truncate">
                      {line.watch.name} × {line.quantity}
                    </dt>
                    <dd className="tabular-nums">{formatPrice(line.subtotal)}</dd>
                  </div>
                ))}
                <div className="mt-2 flex items-baseline justify-between border-t border-grey/50 pt-3">
                  <dt className="font-bold">Total</dt>
                  <dd className="font-[family-name:var(--font-display)] text-3xl text-bordeaux tabular-nums">{formatPrice(total)}</dd>
                </div>
              </dl>
              <button type="button" onClick={() => setCheckout(true)} className="btn btn-filled btn-dark w-full text-sm">
                Checkout
              </button>
              <Link href={collection} className="btn btn-filled btn-light w-full gap-2 text-sm [&_svg]:size-4">
                <ArrowLeft strokeWidth={1.75} />
                Continue Shopping
              </Link>
              <p className="text-center text-xs text-dark-grey">You confirm the order with us on WhatsApp after checkout.</p>
            </aside>
          </div>
        )}
      </div>

      <CheckoutModal open={checkout} onOpenChange={setCheckout} lines={lines} total={total} count={count} onPlaced={cart.clear} />
    </main>
  )
}
