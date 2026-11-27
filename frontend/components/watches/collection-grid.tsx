"use client"

import { useEffect, useState } from "react"
import { WatchCard } from "@/components/watches/watch-card"
import { cn } from "@/lib/utils"
import { type Watch, WATCH_COLLECTIONS, WATCH_LINES, type WatchLine } from "@/lib/watches"

type Filter = "all" | WatchLine

const TABS: { id: Filter; label: string }[] = [{ id: "all", label: "All" }, ...WATCH_LINES.map((l) => ({ id: l.id, label: l.label }))]

const count = (filter: Filter) => (filter === "all" ? WATCH_COLLECTIONS.length : WATCH_COLLECTIONS.filter((w) => w.line === filter).length)

/** Line from a `#line-<id>` link (footer, menu), so those links open the grid on that line. */
function filterFromHash(): Filter {
  const id = window.location.hash.replace(/^#line-/, "")
  return WATCH_LINES.some((l) => l.id === id) ? (id as WatchLine) : "all"
}

/**
 * Every watch in one even grid (1 column on very small phones, 2 from 384px, 3 from 768px, 4 from 1025px: the 16 models make a
 * full 4 × 4), with line tabs above it. `#line-<id>` links select that line.
 */
export function CollectionGrid() {
  const [filter, setFilter] = useState<Filter>("all")

  useEffect(() => {
    const sync = () => setFilter(filterFromHash())
    sync()
    window.addEventListener("hashchange", sync)
    return () => window.removeEventListener("hashchange", sync)
  }, [])

  const select = (next: Filter) => {
    setFilter(next)
    history.replaceState(null, "", next === "all" ? window.location.pathname : `#line-${next}`)
  }

  const watches: Watch[] = filter === "all" ? WATCH_COLLECTIONS : WATCH_COLLECTIONS.filter((w) => w.line === filter)
  const line = WATCH_LINES.find((l) => l.id === filter)

  return (
    <div id={line ? `line-${line.id}` : "collection"} className="scroll-mt-28">
      {/* Anchors for links to a line: they all land on the grid. */}
      {WATCH_LINES.map((l) => l.id !== filter && <span key={l.id} id={`line-${l.id}`} aria-hidden className="block scroll-mt-28" />)}

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-grey/50 pb-4">
        <div role="tablist" aria-label="Filter by line" className="-mx-4 flex w-[calc(100%+2rem)] gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] m:mx-0 m:w-auto m:flex-wrap m:overflow-visible m:px-0 [&::-webkit-scrollbar]:hidden">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => select(tab.id)}
              className={cn(
                "btn btn-filled shrink-0 text-[0.75rem] [--btn-height:2.5rem] [--padding:1.1rem] m:[--padding:1.25rem]",
                filter === tab.id ? "btn-dark" : "btn-light",
              )}
            >
              {tab.label}
              <span className="ms-1 opacity-70">{count(tab.id)}</span>
            </button>
          ))}
        </div>
        <p className="legend100 text-dark-grey max-m:hidden">{line ? line.tagline : "Every Marz model, in every line"}</p>
      </div>

      <ul className="grid grid-cols-1 gap-x-3 gap-y-5 xs:grid-cols-2 m:grid-cols-3 m:gap-x-4 m:gap-y-6 l:grid-cols-4 l:gap-x-5 l:gap-y-7">
        {watches.map((watch, i) => (
          <li key={watch.slug} id={`watch-${watch.slug}`} className="scroll-mt-28">
            <WatchCard watch={watch} priority={i < 4} />
          </li>
        ))}
      </ul>
    </div>
  )
}
