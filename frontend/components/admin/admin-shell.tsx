"use client"

import { useState, useSyncExternalStore, type ReactNode } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ChevronsLeft, ExternalLink, Film, LayoutDashboard, LogOut, Mail, Menu, Settings, ShoppingBag, Trash2, Watch, X } from "lucide-react"
import { BRAND } from "@/brand/brand"
import { ADMIN_PATH, adminHref } from "@/lib/admin-path"
import type { OrderStatus } from "@/lib/shop-types"
import { cn } from "@/lib/utils"

const COLLAPSED_KEY = "marz-admin-sidebar"
const COLLAPSED_EVENT = "marz-admin-sidebar-change"

/** Collapsed or not, remembered on this device (expanded on the server and on first visit). */
function useCollapsed() {
  const collapsed = useSyncExternalStore(
    (callback) => {
      window.addEventListener(COLLAPSED_EVENT, callback)
      return () => window.removeEventListener(COLLAPSED_EVENT, callback)
    },
    () => {
      try {
        return localStorage.getItem(COLLAPSED_KEY) === "1"
      } catch {
        return false
      }
    },
    () => false,
  )
  const toggle = () => {
    try {
      localStorage.setItem(COLLAPSED_KEY, collapsed ? "0" : "1")
    } catch {}
    window.dispatchEvent(new Event(COLLAPSED_EVENT))
  }
  return [collapsed, toggle] as const
}

const NAV = [
  { href: adminHref(), label: "Overview", icon: LayoutDashboard },
  { href: adminHref("products"), label: "Products", icon: Watch },
  { href: adminHref("orders"), label: "Orders", icon: ShoppingBag },
  { href: adminHref("media"), label: "Media", icon: Film },
  { href: adminHref("messages"), label: "Messages", icon: Mail },
  { href: adminHref("recycle-bin"), label: "Recycle bin", icon: Trash2 },
  { href: adminHref("settings"), label: "Settings", icon: Settings },
]

/**
 * Admin frame: an Oxblood Ink sidebar that collapses to icons (remembered on this device; a drawer on phones)
 * and a Porcelain work area with the page title, a link to the shop and sign out.
 */
export const ORDER_TABS: { status: OrderStatus; label: string }[] = [
  { status: "new", label: "New orders" },
  { status: "pending", label: "Pending orders" },
  { status: "accepted", label: "Accepted orders" },
]

export function AdminShell({
  unread,
  orders,
  binned,
  name,
  children,
}: {
  unread: number
  orders: Record<OrderStatus, number>
  /** Items in the recycle bin. */
  binned: number
  /** The signed-in admin's name (Settings). */
  name: string
  children: ReactNode
}) {
  const pathname = decodeURIComponent(usePathname())
  const status = useSearchParams().get("status")
  const router = useRouter()
  const [collapsed, toggle] = useCollapsed()
  const [drawer, setDrawer] = useState(false)

  const active = (href: string) => (href === ADMIN_PATH ? pathname === ADMIN_PATH : pathname.startsWith(href))
  const current = NAV.find((item) => active(item.href))

  const signOut = async () => {
    await fetch("/api/admin/logout", { method: "POST" })
    router.replace(adminHref("login"))
    router.refresh()
  }

  const sidebar = (mobile: boolean) => {
    const slim = collapsed && !mobile
    return (
      <nav aria-label="Admin" className="flex h-full flex-col bg-ink text-blush">
        <div className={cn("flex h-16 items-center border-b border-blush/10", slim ? "justify-center px-2" : "justify-between px-5")}>
          <Link href={ADMIN_PATH} aria-label="Marz admin - Overview" className="block transition-[filter] hover:brightness-125">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={slim ? BRAND.logos.markOnDark.src : BRAND.logos.horizontalOnDark.src}
              alt=""
              className={slim ? "h-6 w-auto" : "h-7 w-auto"}
            />
          </Link>
          {mobile && (
            <button type="button" aria-label="Close menu" onClick={() => setDrawer(false)} className="grid size-10 place-items-center rounded-full hover:bg-blush/10">
              <X className="size-5" strokeWidth={1.5} />
            </button>
          )}
        </div>
        <ul className="flex-1 space-y-1 p-3">
          {NAV.map(({ href, label, icon: Icon }) => {
            const on = active(href)
            const badge = label === "Messages" ? unread : label === "Orders" ? orders.new : 0
            const quiet = label === "Recycle bin" ? binned : 0
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setDrawer(false)}
                  title={slim ? label : undefined}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "relative flex h-11 items-center gap-3 rounded-xl text-sm font-medium transition-colors duration-200",
                    slim ? "justify-center px-0" : "px-3.5",
                    on ? "bg-rose-gold text-ink" : "text-blush/80 hover:bg-blush/10 hover:text-blush",
                  )}
                >
                  <Icon className="size-[1.15rem] shrink-0" strokeWidth={1.5} />
                  {!slim && <span className="flex-1">{label}</span>}
                  {quiet > 0 && !slim && (
                    <span className={cn("min-w-5 rounded-full px-1.5 text-center text-[0.6875rem] leading-5 font-bold", on ? "bg-ink/15" : "bg-blush/10")}>
                      {quiet}
                    </span>
                  )}
                  {badge > 0 && (
                    <span
                      className={cn(
                        "grid min-w-5 place-items-center rounded-full px-1.5 text-[0.6875rem] leading-5 font-bold",
                        on ? "bg-ink text-rose-gold" : "bg-rose-gold text-ink",
                        slim && "absolute end-1.5 top-1",
                      )}
                    >
                      {badge}
                    </span>
                  )}
                </Link>
                {label === "Orders" && !slim && (
                  <ul className="mt-1 ms-6 space-y-0.5 border-s border-blush/15 ps-3">
                    {ORDER_TABS.map((tab) => {
                      const here = on && (status ?? "new") === tab.status
                      return (
                        <li key={tab.status}>
                          <Link
                            href={`${href}?status=${tab.status}`}
                            onClick={() => setDrawer(false)}
                            aria-current={here ? "page" : undefined}
                            className={cn(
                              "flex h-9 items-center justify-between gap-2 rounded-lg px-3 text-[0.8125rem] transition-colors duration-200",
                              here ? "bg-blush/12 font-bold text-blush" : "text-blush/65 hover:bg-blush/10 hover:text-blush",
                            )}
                          >
                            {tab.label.replace(" orders", "")}
                            <span className={cn("min-w-5 rounded-full px-1.5 text-center text-[0.6875rem] leading-5 font-bold", tab.status === "new" && orders.new ? "bg-rose-gold text-ink" : "bg-blush/10")}>
                              {orders[tab.status]}
                            </span>
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
        <div className="space-y-1 border-t border-blush/10 p-3">
          <Link
            href="/"
            target="_blank"
            title={slim ? "View site" : undefined}
            className={cn("flex h-10 items-center gap-3 rounded-xl text-sm text-blush/70 transition-colors hover:bg-blush/10 hover:text-blush", slim ? "justify-center" : "px-3.5")}
          >
            <ExternalLink className="size-4 shrink-0" strokeWidth={1.5} />
            {!slim && "View site"}
          </Link>
          <button
            type="button"
            onClick={signOut}
            title={slim ? "Sign out" : undefined}
            className={cn("flex h-10 w-full items-center gap-3 rounded-xl text-sm text-blush/70 transition-colors hover:bg-blush/10 hover:text-blush", slim ? "justify-center" : "px-3.5")}
          >
            <LogOut className="size-4 shrink-0" strokeWidth={1.5} />
            {!slim && "Sign out"}
          </button>
          {!mobile && (
            <button
              type="button"
              onClick={toggle}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
              className={cn("flex h-10 w-full items-center gap-3 rounded-xl text-sm text-blush/70 transition-colors hover:bg-blush/10 hover:text-blush", slim ? "justify-center" : "px-3.5")}
            >
              <ChevronsLeft className={cn("size-4 shrink-0 transition-transform duration-300", collapsed && "rotate-180")} strokeWidth={1.5} />
              {!slim && "Collapse"}
            </button>
          )}
        </div>
      </nav>
    )
  }

  return (
    <div className="flex min-h-screen bg-white text-light-black">
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 transition-[width] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] m:block",
          collapsed ? "w-[4.5rem]" : "w-64",
        )}
      >
        {sidebar(false)}
      </aside>

      {/* Phones: the sidebar opens as a drawer over a blurred page. */}
      <div className={cn("fixed inset-0 z-[9000] m:hidden", drawer ? "pointer-events-auto" : "pointer-events-none")}>
        <div
          aria-hidden
          onClick={() => setDrawer(false)}
          className={cn("absolute inset-0 bg-ink/35 backdrop-blur-[6px] transition-opacity duration-300", drawer ? "opacity-100" : "opacity-0")}
        />
        <aside className={cn("absolute inset-y-0 start-0 w-72 shadow-2xl transition-transform duration-300", drawer ? "translate-x-0" : "-translate-x-full")}>
          {sidebar(true)}
        </aside>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-[50] flex h-16 items-center gap-3 border-b border-grey/30 bg-white/90 px-4 backdrop-blur m:px-8">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setDrawer(true)}
            className="btn-icon btn-light m:hidden [&_svg]:size-5"
          >
            <Menu strokeWidth={1.5} />
          </button>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-medium">{current?.label ?? "Admin"}</h1>
          <Link
            href={adminHref("settings")}
            title="Settings"
            className="ms-auto flex items-center gap-2.5 rounded-full py-1 ps-1 pe-1 transition-colors hover:bg-surface s:pe-3"
          >
            <span className="grid size-8 place-items-center rounded-full bg-ink font-[family-name:var(--font-display)] text-base text-rose-gold">
              {name.slice(0, 1).toUpperCase()}
            </span>
            <span className="hidden text-sm font-medium s:block">{name}</span>
          </Link>
        </header>
        <main className="flex-1 px-4 py-6 m:px-8 m:py-8">{children}</main>
      </div>
    </div>
  )
}
