"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { BentoItem } from "@/lib/navigation"
import { resolveHref } from "@/lib/site"
import { cn } from "@/lib/utils"

function BentoCell({ item, onNavigate }: { item: BentoItem; onNavigate?: () => void }) {
  const pathname = usePathname()
  const target = resolveHref(item.href)
  const active = pathname === target.href
  return (
    <li>
      <Link
        href={target.href}
        onClick={onNavigate}
        className={cn("bento-cell", active && "active")}
        aria-current={active ? "page" : undefined}
      >
        <figure className="bento-figure">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="bento-asset" src={item.image} alt="" loading="lazy" decoding="async" />
          <figcaption className="bento-caption">{item.label}</figcaption>
        </figure>
      </Link>
    </li>
  )
}

/** Image-card grid of watches in the navigation. */
export function Bento({ items, onNavigate, className }: { items: BentoItem[]; onNavigate?: () => void; className?: string }) {
  return (
    <ul className={cn("bento-grid", className)}>
      {items.map((item) => (
        <BentoCell key={item.href} item={item} onNavigate={onNavigate} />
      ))}
    </ul>
  )
}
