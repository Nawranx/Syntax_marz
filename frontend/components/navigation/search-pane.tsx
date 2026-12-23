"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AnimatePresence, motion } from "framer-motion"
import { Icon } from "@/components/icons/icon"
import { searchShortcuts, searchWatches } from "@/lib/navigation"
import { useCatalog } from "@/components/providers/catalog"
import { localPath, resolveHref } from "@/lib/site"
import { watchPath } from "@/lib/watches"
import { useNav } from "./nav-context"

const HISTORY_KEY = "searchList"

function readHistory(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]")
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string").slice(0, 5) : []
  } catch {
    return []
  }
}

/** Search pane dropping from the top bar. */
export function SearchPane() {
  const catalog = useCatalog()
  const nav = useNav()
  const router = useRouter()
  const open = nav.pane === "search"
  const input = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState("")
  const [history, setHistory] = useState<string[]>([])
  const results = searchWatches(catalog, value)

  useEffect(() => {
    if (!open) return
    const id = setTimeout(() => {
      setHistory(readHistory())
      input.current?.focus({ preventScroll: true })
    }, 150)
    return () => clearTimeout(id)
  }, [open])

  const submit = (query: string) => {
    const q = query.trim()
    if (!q) return
    const next = [q, ...readHistory().filter((item) => item !== q)].slice(0, 5)
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
    } catch {}
    setHistory(next)
    const [first] = searchWatches(catalog, q)
    nav.close()
    if (first) router.push(localPath(watchPath(first.slug)))
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Search"
          className="fixed inset-x-0 top-0 z-[9997] max-h-[100svh] overflow-y-auto overscroll-contain bg-white pt-[var(--nav-main-bar-height)] pb-12 max-m:top-[var(--nav-main-bar-height)] max-m:max-h-[calc(100svh-var(--nav-main-bar-height))] max-m:pt-0 max-m:pb-[calc(3rem+env(safe-area-inset-bottom))] m:pb-16"
          initial={{ y: "-100%" }}
          animate={{ y: 0 }}
          exit={{ y: "-100%" }}
          transition={{ duration: 0.45, ease: "easeOut" }}
        >
          <div className="full-grid">
            <div className="col-[main] mx-auto w-[calc(var(--grid-col-unit)*6+var(--grid-gap)*5)] max-w-[max(500px,34.72rem)]">
              <form
                role="search"
                className="mt-6 m:mt-[8.25rem]"
                onSubmit={(e) => {
                  e.preventDefault()
                  submit(value)
                }}
              >
                <div className="relative flex flex-col justify-center">
                  <button type="submit" aria-label="Search" className="absolute start-0 bg-transparent px-5 text-dark-grey">
                    <Icon type="search" className="mt-1" />
                  </button>
                  <input
                    ref={input}
                    type="search"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    aria-label="Search the Marz collection"
                    placeholder="Search watches"
                    className="w-full appearance-none rounded-[50px] border-0 bg-light-grey py-2.5 ps-[2.9375rem] pe-10 text-base font-light text-light-black outline-none placeholder:text-dark-grey focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-search-cancel-button]:appearance-none"
                  />
                  {value && (
                    <button
                      type="button"
                      aria-label="Clear"
                      className="absolute end-2 flex size-5 items-center justify-center rounded-full bg-accent text-on-accent"
                      onClick={() => {
                        setValue("")
                        input.current?.focus()
                      }}
                    >
                      <Icon type="close" className="size-[0.4rem]" />
                    </button>
                  )}
                </div>
              </form>
              <div className="pt-5">
                {value.trim() && (
                  <div className="mb-6" aria-live="polite">
                    <p className="body40 pb-4 font-bold text-accent">
                      {results.length ? `${results.length} ${results.length === 1 ? "watch" : "watches"}` : "No watches found"}
                    </p>
                    <ul className="grid gap-2">
                      {results.map((watch) => (
                        <li key={watch.slug}>
                          <Link
                            href={localPath(watchPath(watch.slug))}
                            onClick={nav.close}
                            className="flex items-center gap-4 rounded-md p-1 no-underline transition-colors hover:bg-light-grey"
                          >
                            <span className="grid size-14 shrink-0 place-items-center rounded-md bg-surface">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={watch.image} alt="" className="product-photo size-full object-contain p-1" />
                            </span>
                            <span>
                              <span className="body40 block font-bold text-light-black">{watch.name}</span>
                              <span className="legend100 block text-dark-grey">{watch.kicker} · {watch.tagline}</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {history.length > 0 && (
                  <div className="mb-6">
                    <div className="flex w-full items-center justify-between pb-4">
                      <span className="body40 font-bold text-accent">Recently searched</span>
                      <button
                        type="button"
                        className="flex items-center gap-1.5 bg-transparent text-xs font-normal text-black"
                        onClick={() => {
                          try { localStorage.removeItem(HISTORY_KEY) } catch {}
                          setHistory([])
                        }}
                      >
                        Clear
                        <span className="flex size-4 items-center justify-center rounded-full bg-[#f2f2f2]">
                          <Icon type="close" className="size-1.5" />
                        </span>
                      </button>
                    </div>
                    <ul>
                      {history.map((item) => (
                        <li key={item}>
                          <button
                            type="button"
                            className="body40 w-full bg-transparent py-[0.3125rem] max-m:py-2.5 text-start font-normal text-dark-grey m:hover:font-bold"
                            onClick={() => {
                              setValue(item)
                              submit(item)
                            }}
                          >
                            {item}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <p className="body40 pb-4 font-bold text-accent">Shortcuts</p>
                <ul className="flex flex-col">
                  {searchShortcuts(catalog).map((shortcut) => {
                    const target = resolveHref(shortcut.href)
                    return (
                      <li key={shortcut.href}>
                        <a
                          href={target.href}
                          aria-label={shortcut.ariaLabel}
                          className="body40 block py-[0.3125rem] max-m:py-2.5 font-normal text-light-black decoration-rose-gold decoration-1 underline-offset-4 transition-colors duration-300 hover:text-accent hover:underline transition-colors duration-300 hover:text-accent"
                          {...(target.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        >
                          {shortcut.label}
                        </a>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
