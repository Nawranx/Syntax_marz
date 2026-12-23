"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { BrandIcon } from "@/components/icons/brand-icon"
import { useCart } from "@/lib/cart"
import { useFavourites } from "@/lib/favourites"
import { localPath, ROUTES } from "@/lib/site"
import { cn } from "@/lib/utils"
import { BRAND } from "@/brand/brand"
import { useNav } from "./nav-context"

const toolClass =
  "pointer-events-auto relative flex min-w-10 max-m:min-w-11 items-center justify-center gap-[0.5em] px-2 py-[0.8rem] legend100 font-normal text-light-black transition-colors duration-300 hover:text-bordeaux focus-visible:text-bordeaux [&_svg]:size-5 [&_svg]:transition-transform [&_svg]:duration-300 hover:[&_svg]:-translate-y-0.5 m:[&_svg]:size-[1.35rem] " +
  "after:absolute after:inset-x-2 after:bottom-2 after:h-px after:origin-left after:scale-x-0 after:bg-bordeaux after:transition-transform after:duration-300 after:ease-out hover:after:scale-x-100 focus-visible:after:scale-x-100"

function Burger({ open }: { open: boolean }) {
  const transition = { duration: 0.3, ease: [0.25, 1, 0.5, 1] as const }
  return (
    <span aria-hidden="true" className="relative block h-3 w-[1.25rem] m:w-4">
      <motion.span
        className="absolute inset-x-0 top-[2px] block h-[2px] origin-center rounded-full bg-current"
        animate={open ? { top: 5, rotate: 45 } : { top: 2, rotate: 0 }}
        transition={transition}
      />
      <motion.span
        className="absolute inset-x-0 top-[8px] block h-[2px] origin-center rounded-full bg-current"
        animate={open ? { top: 5, rotate: -45 } : { top: 8, rotate: 0 }}
        transition={transition}
      />
    </span>
  )
}

function HomeLogoLink({ className }: { className?: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const { close } = useNav()

  const goHome = (e: React.MouseEvent<HTMLAnchorElement>) => {
    close()
    const onHome = pathname === "/" || pathname === "/en-sg"
    if (onHome) {
      e.preventDefault()
      window.scrollTo({ top: 0, behavior: "smooth" })
      if (window.location.hash) {
        router.replace("/", { scroll: false })
      }
      return
    }
    sessionStorage.setItem("marz-home-scroll-top", "1")
  }

  return (
    <Link href="/" aria-label="Marz - Go to home page" className={className} onClick={goHome}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={BRAND.logos.horizontalOnLight.src}
        alt=""
        width={BRAND.logos.horizontalOnLight.width}
        height={BRAND.logos.horizontalOnLight.height}
        className="h-6 w-auto object-contain max-xs:h-4 m:h-8"
      />
    </Link>
  )
}

/** Sticky top bar: menu toggle, Marz logo, search / get in touch / wishlist. */
export function MainBar() {
  const nav = useNav()
  const { list } = useFavourites()
  const { count: cartCount } = useCart()
  const anyOpen = nav.pane !== null && nav.pane !== "sub"
  const menuOpen = nav.pane === "menu"

  return (
    <header
      data-main-bar
      className={cn(
        "nav-main-bar sticky top-0 z-[9995] grid h-[var(--nav-main-bar-height)] w-full border-b border-ink/[0.08] bg-white text-light-black transition-transform duration-300 ease-out",
        "*:col-start-1 *:row-start-1",
        !nav.pinned && !anyOpen && "-translate-y-full",
      )}
    >
      {/*
        Desktop: 7.25rem in from the edges. On ultrawide and curved screens the page content stops at 150rem and
        centres, so the bar's items follow the content edge too (same offset as where the cap starts, ~2570px).
      */}
      <ul className="pointer-events-none flex items-center justify-between px-5 l:px-[max(7.25rem,calc((100vw-150rem)/2-7.036rem))]">
        <li className="-ms-4 flex items-center">
          <button
            type="button"
            className={cn(toolClass, "gap-[0.466rem] p-4")}
            aria-expanded={menuOpen}
            aria-controls="nav-menu"
            onClick={() => (menuOpen || nav.pane === "search" ? nav.close() : nav.open("menu"))}
          >
            <Burger open={anyOpen} />
            <span className="max-m:visually-hidden">{anyOpen ? "Close" : "Menu"}</span>
          </button>
          {/* Phones: search sits beside the menu, so the centred logo has room between the two icon groups. */}
          <button
            type="button"
            className={cn(toolClass, "m:hidden", anyOpen && "pointer-events-none opacity-0")}
            aria-expanded={nav.pane === "search"}
            aria-hidden={anyOpen}
            onClick={() => nav.open("search")}
            tabIndex={anyOpen ? -1 : undefined}
          >
            <BrandIcon type="search" />
            <span className="visually-hidden">Search</span>
          </button>
        </li>
        <li className="flex items-center">
          <motion.div
            className="flex items-center gap-[0.5rem] m:gap-[1.35rem] xl:gap-[2.4rem]"
            animate={{ opacity: anyOpen ? 0 : 1 }}
            transition={{ duration: 0.3 }}
            style={{ pointerEvents: anyOpen ? "none" : undefined }}
            aria-hidden={anyOpen}
          >
            <button
              type="button"
              className={cn(toolClass, "max-m:hidden")}
              aria-expanded={nav.pane === "search"}
              onClick={() => nav.open("search")}
              tabIndex={anyOpen ? -1 : undefined}
            >
              <BrandIcon type="search" />
              {/* Small tablets: icon only, so the labels don't run into the centred logo. */}
              <span className="max-[60rem]:visually-hidden">Search</span>
            </button>
            <Link
              href={localPath(ROUTES.getInTouch)}
              className={cn(toolClass, "max-m:hidden")}
              tabIndex={anyOpen ? -1 : undefined}
            >
              <BrandIcon type="contact" />
              <span className="max-[60rem]:visually-hidden">Get in touch</span>
            </Link>
            <Link
              href={localPath(ROUTES.wishlist)}
              className={cn(toolClass, "m:pe-1")}
              tabIndex={anyOpen ? -1 : undefined}
            >
              <BrandIcon type="heart" filled={list.length > 0} className={cn(list.length && "text-bordeaux")} />
              <span className="visually-hidden">Wishlist</span>
              {list.length > 0 && (
                <span className="absolute end-0 top-[0.35rem] min-w-3.5 rounded-full bg-rose-gold px-1 text-center text-[0.625rem] leading-[0.875rem] font-bold text-ink">
                  {list.length}
                </span>
              )}
            </Link>
            <Link
              href={localPath(ROUTES.cart)}
              aria-label={cartCount ? `Your cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}` : "Your cart"}
              className={cn(toolClass, "m:pe-1")}
              tabIndex={anyOpen ? -1 : undefined}
            >
              <BrandIcon type="bag" className={cn(cartCount > 0 && "text-bordeaux")} />
              <span className="visually-hidden">Cart</span>
              {cartCount > 0 && (
                <span
                  key={cartCount}
                  className="absolute end-0 top-[0.35rem] min-w-3.5 animate-[cart-pop_0.45s_ease-out] rounded-full bg-rose-gold px-1 text-center text-[0.625rem] leading-[0.875rem] font-bold text-ink"
                >
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </Link>
          </motion.div>
        </li>
      </ul>
      <div className="pointer-events-none flex items-center justify-center">
        <HomeLogoLink className="pointer-events-auto flex items-center justify-center p-2 transition-[filter,transform] duration-300 hover:scale-[1.03] hover:brightness-125" />
      </div>
    </header>
  )
}
