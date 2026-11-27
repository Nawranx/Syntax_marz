"use client"

import { useCallback, useSyncExternalStore } from "react"

const KEY = "marz-wishlist"
const EVENT = "marz-wishlist-change"
const EMPTY: string[] = []

let cache: string[] | null = null

function read(): string[] {
  if (cache) return cache
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]")
    cache = Array.isArray(parsed) ? parsed.filter((v) => typeof v === "string") : []
  } catch {
    cache = []
  }
  return cache
}

function write(next: string[]) {
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {}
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

/** Wishlist of watch style ids (`slug:style`, see `styleId`), persisted locally. */
export function useFavourites() {
  const list = useSyncExternalStore(subscribe, read, () => EMPTY)
  const toggle = useCallback((id: string) => {
    const current = read()
    write(current.includes(id) ? current.filter((r) => r !== id) : [id, ...current])
  }, [])
  const remove = useCallback((id: string) => write(read().filter((r) => r !== id)), [])
  const clear = useCallback(() => write([]), [])
  return { list, has: (id: string) => list.includes(id), toggle, remove, clear }
}
