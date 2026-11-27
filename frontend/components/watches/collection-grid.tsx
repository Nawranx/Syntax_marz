"use client"

import { useEffect, useState } from "react"
import { useCatalog } from "@/components/providers/catalog"
import { WatchCard } from "@/components/watches/watch-card"
import { watchesIn } from "@/lib/catalog-shared"
import { cn } from "@/lib/utils"

/**
 * Every watch in one even grid (1 column on very small phones, 2 from 384px, 3 from 768px, 4 from 1025px: the 16 models make a
 * full 4 × 4), with collection tabs above it (built-in lines and collections added in the admin). `#line-<id>`
 * links select that collection.
 */
export function CollectionGrid() {
  const catalog = useCatalog()
  const [filter, setFilter] = useState("all")
  const collections = catalog.collections.filter((c) => watchesIn(catalog, c.id).length > 0)

  useEffect(() => {
    const sync = () => {
      const id = window.location.hash.replace(/^#line-/, "")
      setFilter(catalog.collections.some((c) => c.id === id) ? id : "all")
    }
    sync()
    window.addEventListener("hashchange", sync)
    return () => window.removeEventListener("hashchange", sync)
  }, [catalog.collections])

  const select = (next: string) => {
    setFilter(next)
    history.replaceState(null, "", next === "all" ? window.location.pathname : `#line-${next}`)
  }

  const tabs = [{ id: "all", label: "All", count: catalog.watches.length }, ...collections.map((c) => ({ id: c.id, label: c.label, count: watchesIn(catalog, c.id).length }))]
  const watches = filter === "all" ? catalog.watches : watchesIn(catalog, filter)
  const line = catalog.collections.find((c) => c.id === filter)

  return (
    <div id={line ? `line-${line.id}` : "collection"} className="scroll-mt-28">
      {/* Anchors for links to a collection: they all land on the grid. */}
      {collections.map((c) => c.id !== filter && <span key={c.id} id={`line-${c.id}`} aria-hidden className="block scroll-mt-28" />)}

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-grey/50 pb-4">
        <div role="tablist" aria-label="Filter by collection" className="-mx-4 flex w-[calc(100%+2rem)] gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] m:mx-0 m:w-auto m:flex-wrap m:overflow-visible m:px-0 [&::-webkit-scrollbar]:hidden">
          {tabs.map((tab) => (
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
              <span className="ms-1 opacity-70">{tab.count}</span>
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
