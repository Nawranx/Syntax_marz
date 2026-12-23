"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { localPath, ROUTES } from "@/lib/site"
import { useCatalog } from "@/components/providers/catalog"
import { findStyle } from "@/lib/catalog-shared"
import { watchPath } from "@/lib/watches"

type Props = {
  /** Style ids (`slug:style`). Unknown ids are skipped. */
  ids: string[]
  onRemove: (id: string) => void
  /** Extra button shown before "Remove". */
  action?: (id: string) => ReactNode
}

/** Rows of saved watches, for the wishlist. */
export function SavedList({ ids, onRemove, action }: Props) {
  const catalog = useCatalog()
  const items = ids.map((id) => findStyle(catalog, id)).filter((item) => item !== null)
  return (
    <ul className="divide-y divide-grey border-y border-grey">
      {items.map(({ id, watch, style, image }) => (
        <li key={id} className="flex flex-col gap-4 py-6 s:flex-row s:items-center">
          <Link href={localPath(watchPath(watch.slug))} className="block w-full max-w-[140px] shrink-0 overflow-hidden rounded-md bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt={`${watch.name}, style ${style}`} className="product-photo aspect-square w-full object-contain p-2" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="surtitle70 text-kicker uppercase">{watch.kicker}</p>
            <Link href={localPath(watchPath(watch.slug))} className="headline30 hover:underline">
              {watch.name}
            </Link>
            <p className="legend100 mt-1 text-dark-grey">
              {watch.tagline}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {action?.(id)}
            <button
              type="button"
              className="btn btn-outline inline-flex min-h-10 items-center rounded-full px-5 text-sm"
              onClick={() => onRemove(id)}
            >
              Remove
            </button>
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Shown when the wishlist has nothing in it. */
export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-md bg-surface p-8 text-center max-xs:px-3">
      <p className="body40 mb-5 text-dark-grey m:text-lg">{children}</p>
      {/* The smallest phones (320px): a little less padding and letter spacing so the button fits the screen. */}
      <Link href={localPath(ROUTES.collection)} className="btn btn-filled btn-dark inline-flex min-h-11 items-center px-6 text-sm max-xs:px-3.5 max-xs:tracking-[0.04em]">
        Explore the collection
      </Link>
    </div>
  )
}
