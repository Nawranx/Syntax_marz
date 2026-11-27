"use client"

import { useCallback, useMemo, useSyncExternalStore } from "react"
import { type Catalog, findWatch } from "@/lib/catalog-shared"
import { roundMoney } from "@/lib/money"
import type { Watch } from "@/lib/watches"

/** One cart line: a watch in one colour (1-based) and a quantity. */
export type CartItem = { slug: string; colour: number; quantity: number }

export const MAX_QUANTITY = 20
const KEY = "marz-cart-v2"
const EVENT = "marz-cart-change"
/** Fired after "Add to cart" so the confirmation can show which watch was added. */
export const ADDED_EVENT = "marz-cart-added"

const EMPTY: CartItem[] = []
let cache: CartItem[] | null = null

const clamp = (n: number) => Math.min(Math.max(Math.round(n) || 1, 1), MAX_QUANTITY)

function read(): CartItem[] {
  if (cache) return cache
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]")
    cache = Array.isArray(parsed)
      ? parsed
          .filter((i) => typeof i?.slug === "string")
          .map((i) => ({ slug: i.slug, colour: Math.max(1, Number(i.colour) || 1), quantity: clamp(Number(i.quantity)) }))
      : []
  } catch {
    cache = []
  }
  return cache
}

function write(next: CartItem[]) {
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* storage full or blocked: the cart still works for this visit */
  }
  window.dispatchEvent(new Event(EVENT))
}

function subscribe(callback: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null
      callback()
    }
  }
  window.addEventListener(EVENT, callback)
  window.addEventListener("storage", onStorage)
  return () => {
    window.removeEventListener(EVENT, callback)
    window.removeEventListener("storage", onStorage)
  }
}

const noop = () => () => {}

const same = (a: CartItem, slug: string, colour: number) => a.slug === slug && a.colour === colour

/**
 * Shopping cart kept in this browser (it survives page changes and refreshes, and stays in step across tabs).
 * Adding the same watch in the same colour again raises its quantity instead of adding a second line.
 */
export function useCart() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY)
  // False on the server and during hydration, before the saved cart has been read from this browser.
  const ready = useSyncExternalStore(noop, () => true, () => false)

  const add = useCallback((slug: string, colour = 1, quantity = 1) => {
    const current = read()
    const existing = current.find((i) => same(i, slug, colour))
    write(
      existing
        ? current.map((i) => (i === existing ? { ...i, quantity: clamp(i.quantity + quantity) } : i))
        : [...current, { slug, colour, quantity: clamp(quantity) }],
    )
    window.dispatchEvent(new CustomEvent(ADDED_EVENT, { detail: { slug, colour, quantity } }))
  }, [])

  const setQuantity = useCallback((slug: string, colour: number, quantity: number) => {
    write(read().map((i) => (same(i, slug, colour) ? { ...i, quantity: clamp(quantity) } : i)))
  }, [])

  const remove = useCallback((slug: string, colour: number) => write(read().filter((i) => !same(i, slug, colour))), [])
  const clear = useCallback(() => write([]), [])

  return { items, ready, count: items.reduce((n, i) => n + i.quantity, 0), add, setQuantity, remove, clear }
}

export type CartLine = CartItem & { watch: Watch; unitPrice: number; subtotal: number; colourName: string; image: string }

/** Cart lines joined with the catalog (watches that no longer exist or have no price are left out), with totals. */
export function useCartLines(catalog: Catalog, items: CartItem[]) {
  return useMemo(() => {
    const lines: CartLine[] = items.flatMap((item) => {
      const watch = findWatch(catalog, item.slug)
      if (!watch || !watch.price) return []
      const colour = Math.min(item.colour, watch.images.length)
      return [
        {
          ...item,
          colour,
          watch,
          unitPrice: watch.price,
          subtotal: roundMoney(watch.price * item.quantity),
          colourName: watch.colours[colour - 1] ?? `Colour ${colour}`,
          image: watch.images[colour - 1] ?? watch.image,
        },
      ]
    })
    return {
      lines,
      total: roundMoney(lines.reduce((sum, l) => sum + l.subtotal, 0)),
      count: lines.reduce((n, l) => n + l.quantity, 0),
    }
  }, [catalog, items])
}
