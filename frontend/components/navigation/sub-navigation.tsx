"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import Link from "next/link"
import { animate, motion, type MotionStyle, useMotionValue, useMotionValueEvent } from "framer-motion"
import { Icon } from "@/components/icons/icon"
import type { BentoItem, NavLink } from "@/lib/navigation"
import { resolveHref } from "@/lib/site"
import { Bento } from "./bento"
import { useNav } from "./nav-context"

/** Default transition of framer-motion for plain values, used by the reference for every pin change. */
const PIN = { duration: 0.3, ease: [0.25, 0.1, 0.35, 1] } as const

type Props = { heading: string; items: BentoItem[]; actions: NavLink[]; back?: NavLink }

/**
 * Sub navigation of the reference (ref: nav-v2/Sub.js, nav-v2/Wrapper.js): a frosted pill at the bottom
 * of the screen, shown while the top bar is hidden (scrolling down) and hidden while it is shown or the
 * footer is on screen. It grows in the first time it appears and expands in place into a centred card.
 */
export function SubNavigation({ heading, items, actions, back }: Props) {
  const nav = useNav()
  const expandedState = nav.pane === "sub"
  const hidden = nav.pane === "menu" || nav.pane === "search"
  const [footerVisible, setFooterVisible] = useState(false)
  const [installed, setInstalled] = useState(false)
  // Keyboard focus on the pill keeps it on screen, whatever the top bar does.
  const [focused, setFocused] = useState(false)

  const pinned = useMotionValue(0)
  const force = useMotionValue(0)
  const install = useMotionValue(0)
  const expanded = useMotionValue(0)
  const display = useMotionValue(0)

  const paneRef = useRef<HTMLDivElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const footer = document.getElementById("footer")
    if (!footer) return
    const observer = new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting))
    observer.observe(footer)
    return () => observer.disconnect()
  }, [])

  // The pill is pinned exactly when the top bar is not.
  useEffect(() => {
    const controls = animate(pinned, nav.pinned && !focused ? 0 : 1, PIN)
    return () => controls.stop()
  }, [nav.pinned, focused, pinned])

  useEffect(() => {
    const controls = animate(force, (footerVisible || hidden) && !focused ? 1 : 0, PIN)
    return () => controls.stop()
  }, [footerVisible, hidden, focused, force])

  useMotionValueEvent(pinned, "change", (latest) => {
    if (latest === 1 && install.get() === 0) {
      animate(install, 1, { duration: 0.45, ease: "easeOut" }).then(() => setInstalled(true))
    }
  })

  // Expand: the pane grows, then its content fades in. Collapse: content first, then the pane.
  useEffect(() => {
    if (expandedState) {
      const a = animate(expanded, 1, PIN)
      const b = animate(display, 1, { duration: 0.4, ease: "easeOut", delay: 0.2 })
      return () => {
        a.stop()
        b.stop()
      }
    }
    if (expanded.get() === 0) return
    const a = animate(display, 0, PIN)
    const b = animate(expanded, 0, { ...PIN, delay: 0.2 })
    return () => {
      a.stop()
      b.stop()
    }
  }, [expandedState, expanded, display])

  // Card height follows its content, up to 80% of the screen.
  useLayoutEffect(() => {
    const wrap = wrapRef.current
    const pane = paneRef.current
    if (!wrap || !pane) return
    const observer = new ResizeObserver(() => pane.style.setProperty("--height", `${wrap.scrollHeight}px`))
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (expandedState) {
      const timer = window.setTimeout(() => closeRef.current?.focus({ preventScroll: true }), 4)
      return () => window.clearTimeout(timer)
    }
  }, [expandedState])

  const close = () => nav.close()

  const paneVars = {
    "--pinned": pinned,
    "--force": force,
    "--installed": install,
    "--expanded": expanded,
    "--display": display,
  } as unknown as MotionStyle

  return (
    <nav aria-label="Page navigation" className="pointer-events-none fixed inset-x-0 top-[5px] bottom-[5px] z-[9998] overflow-hidden">
      <motion.div
        ref={paneRef}
        className="sub-pane"
        data-installed={installed}
        style={{ ...paneVars, pointerEvents: expandedState ? "auto" : "none" }}
        onFocus={(e) => setFocused(e.target.matches(":focus-visible"))}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false)
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={heading}
          inert={!expandedState}
          className="sub-content"
          data-scrollable={expandedState}
          style={{ contentVisibility: expandedState ? "visible" : "hidden" }}
        >
          <button
            ref={closeRef}
            type="button"
            aria-label="Close"
            onClick={close}
            className="sub-close absolute end-[1.8rem] top-0 z-[3] flex translate-y-5 rounded-full after:absolute after:-inset-2 after:content-[''] border-[0.5px] border-grey bg-white p-[0.575rem] text-light-black transition-colors duration-300 hover:text-accent [&_svg]:size-2.5"
          >
            <Icon type="close" />
          </button>
          <div ref={wrapRef} className="sub-wrap h-min">
            <p className="mx-auto mb-5 flex max-w-[75%] items-center justify-center text-center text-[20px] leading-[1.2rem] font-bold text-accent m:mx-0 m:max-w-none m:justify-start m:pe-12 m:text-start m:text-[24px] m:leading-4">
              {heading}
            </p>
            <Bento items={items} onNavigate={nav.close} />
            {actions.length > 0 && (
              <div className="mt-[0.9rem] flex flex-col items-center justify-center gap-3 l:mx-auto l:max-w-[22.5rem]">
                {actions.map((action) => (
                  <Link
                    key={action.href}
                    href={resolveHref(action.href).href}
                    aria-label={action.ariaLabel}
                    onClick={nav.close}
                    className="nav-action"
                  >
                    {action.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {back && (
          <div className="sub-back" inert={!expandedState} style={{ pointerEvents: expandedState ? "auto" : "none" }}>
            <Link
              href={resolveHref(back.href).href}
              aria-label={back.ariaLabel}
              onClick={nav.close}
              className="flex h-9 items-center justify-center rounded-full bg-white px-[1.88rem] text-current no-underline transition-colors duration-300 hover:text-accent m:h-11 m:px-11"
            >
              <span className="text-[12px] font-bold m:text-[14px]">{back.label}</span>
            </Link>
          </div>
        )}

        <button
          ref={toggleRef}
          type="button"
          aria-expanded={expandedState}
          inert={expandedState}
          onClick={() => nav.open("sub")}
          className="sub-toggle"
          style={{ pointerEvents: expandedState ? "none" : "auto" }}
        >
          <span className="flex w-full min-w-0 items-center">
            <span className="ms-5 min-w-0 truncate pe-11 font-bold text-accent m:overflow-visible m:pe-0">{heading}</span>
          </span>
          <span className="sub-toggle-icon pointer-events-none absolute end-[1.88rem] flex items-center">
            <Icon type="chevron" className="size-[1.2rem] -rotate-90 text-light-black transition-colors" />
          </span>
        </button>
      </motion.div>
    </nav>
  )
}
