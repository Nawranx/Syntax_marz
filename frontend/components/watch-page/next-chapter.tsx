"use client"

import Link from "next/link"
import { SlideUp } from "@/components/motion/slide-up"

/**
 * "NEXT" teaser closing the page, pointing to the following watch. Hovering anywhere on it
 * highlights the button, like the reference's next chapter block (.nxtchptr).
 */
export function NextChapter({ title, href, label = "Discover" }: { title: string; href: string; label?: string }) {
  function onClick(e: React.MouseEvent<HTMLElement>) {
    if ((e.target as HTMLElement).closest("a")) return
    e.currentTarget.querySelector<HTMLAnchorElement>("a[href]")?.click()
  }

  return (
    <section onClick={onClick} className="group full-grid cursor-pointer bg-white pt-[clamp(3rem,7vw,6rem)] pb-[clamp(2rem,5vw,4rem)]">
      <SlideUp className="col-[main] grid justify-items-center gap-4 text-center">
        <p className="surtitle70 text-kicker uppercase">Next</p>
        <h2 className="headline70 text-balance text-accent">{title}</h2>
        <Link
          href={href}
          className="btn btn-filled btn-dark"
          aria-label={`${label} - ${title}`}
        >
          {label}
        </Link>
      </SlideUp>
    </section>
  )
}
