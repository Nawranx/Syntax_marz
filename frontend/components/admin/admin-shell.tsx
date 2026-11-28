"use client"

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import {
  ChevronDown,
  ExternalLink,
  Contact as ContactIcon,
  Film,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShoppingBag,
  Trash2,
  Users,
  Watch,
  X,
} from "lucide-react"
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
      localStorage.setItem(COLLAPSED_KEY, localStorage.getItem(COLLAPSED_KEY) === "1" ? "0" : "1")
    } catch {}
    window.dispatchEvent(new Event(COLLAPSED_EVENT))
  }
  return [collapsed, toggle] as const
}

type NavItem = { href: string; label: string; icon: typeof Watch; description: string; adminOnly?: boolean }

const SECTIONS: { title?: string; items: NavItem[] }[] = [
  {
    items: [{ href: adminHref(), label: "Overview", icon: LayoutDashboard, description: "Your shop at a glance: orders, products and messages." }],
  },
  {
    title: "Sales",
    items: [{ href: adminHref("orders"), label: "Orders", icon: ShoppingBag, description: "Orders placed at checkout. Move them from New to Pending to Accepted." }],
  },
  {
    title: "Shop",
    items: [
      { href: adminHref("products"), label: "Products", icon: Watch, description: "Collections, products, photos, prices and featured watches." },
      { href: adminHref("media"), label: "Media", icon: Film, description: "The home page hero video and every product's video." },
      { href: adminHref("messages"), label: "Messages", icon: Mail, description: "Messages sent from the Get in touch page." },
    ],
  },
  {
    title: "Content",
    items: [
      { href: adminHref("faq"), label: "FAQ", icon: HelpCircle, description: "Questions and answers, the privacy policy and the terms on the Help page." },
      { href: adminHref("contact"), label: "Contact", icon: ContactIcon, description: "Address, WhatsApp, phone, email, opening hours and social media links." },
    ],
  },
  {
    title: "Manage",
    items: [
      { href: adminHref("users"), label: "Users", icon: Users, description: "Invite admins and staff, change roles and resend passwords.", adminOnly: true },
      { href: adminHref("recycle-bin"), label: "Recycle bin", icon: Trash2, description: "Deleted items wait here for 30 days. Restore them or delete them for good." },
      { href: adminHref("settings"), label: "Settings", icon: Settings, description: "Your name, email and password." },
    ],
  },
]

const ITEMS = SECTIONS.flatMap((s) => s.items)

export const ORDER_TABS: { status: OrderStatus; label: string }[] = [
  { status: "new", label: "New" },
  { status: "pending", label: "Pending" },
  { status: "accepted", label: "Accepted" },
]

type Props = {
  /** ADMIN: everything; STAFF: no Users page. */
  role: "ADMIN" | "STAFF"
  unread: number
  orders: Record<OrderStatus, number>
  /** Items in the recycle bin. */
  binned: number
  /** The signed-in admin's name (Settings). */
  name: string
  children: ReactNode
}

/**
 * Admin frame: a soft Porcelain frame holding a floating sidebar card (grouped links with counts; collapses
 * to icons with the button next to the logo or Ctrl+B, remembered on this device; a drawer on phones) and the
 * work area with a large page title and the account menu.
 */
export function AdminShell({ role, unread, orders, binned, name, children }: Props) {
  const pathname = decodeURIComponent(usePathname())
  const status = useSearchParams().get("status")
  const router = useRouter()
  const [collapsed, toggle] = useCollapsed()
  const [drawer, setDrawer] = useState(false)

  const active = (href: string) => (href === ADMIN_PATH ? pathname === ADMIN_PATH : pathname.startsWith(href))
  const current = ITEMS.find((item) => active(item.href))

  // Ctrl+B (⌘B on Mac) collapses or expands the sidebar.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault()
        toggle()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [toggle])

  const signOut = async () => {
    await fetch("/api/admin/logout", { method: "POST" })
    router.replace(adminHref("login"))
    router.refresh()
  }

  const badgeFor = (label: string) => (label === "Messages" ? unread : label === "Orders" ? orders.new : 0)
  const countFor = (label: string) => (label === "Recycle bin" ? binned : 0)

  const sidebar = (mobile: boolean) => {
    const slim = collapsed && !mobile
    return (
      <nav aria-label="Admin" className="flex h-full flex-col">
        {/* Logo and the collapse / expand button */}
        <div className={cn("flex items-center gap-2 pt-5 pb-4", slim ? "flex-col px-2" : "justify-between px-4")}>
          <Link href={ADMIN_PATH} aria-label="Marz admin - Overview" className="flex min-w-0 items-center gap-2.5 rounded-lg transition-opacity hover:opacity-80">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={BRAND.logos.markOnLight.src} alt="" className="h-7 w-auto shrink-0" />
            {!slim && (
              <span className="leading-tight">
                <span className="block text-[0.9375rem] font-bold tracking-[0.18em] text-light-black">MARZ</span>
                <span className="block text-[0.6875rem] text-dark-grey">Admin</span>
              </span>
            )}
          </Link>
          {mobile ? (
            <button type="button" aria-label="Close menu" onClick={() => setDrawer(false)} className="grid size-9 place-items-center rounded-lg text-dark-grey hover:bg-ink/5 hover:text-light-black">
              <X className="size-[1.15rem]" strokeWidth={1.5} />
            </button>
          ) : (
            <button
              type="button"
              onClick={toggle}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!collapsed}
              title={`${collapsed ? "Expand" : "Collapse"} sidebar (Ctrl+B)`}
              className="grid size-9 shrink-0 place-items-center rounded-lg text-dark-grey ring-1 ring-plum-grey/15 transition-colors hover:bg-ink/5 hover:text-bordeaux"
            >
              {collapsed ? <PanelLeftOpen className="size-[1.1rem]" strokeWidth={1.5} /> : <PanelLeftClose className="size-[1.1rem]" strokeWidth={1.5} />}
            </button>
          )}
        </div>

        <div className="flex-1 overflow-x-hidden overflow-y-auto px-3 pb-3">
          {SECTIONS.map((section) => ({ ...section, items: section.items.filter((item) => !item.adminOnly || role === "ADMIN") }))
            .filter((section) => section.items.length)
            .map((section, i) => (
            <div key={section.title ?? "main"} className={cn(i > 0 && "mt-5")}>
              {section.title &&
                (slim ? (
                  <div className="mx-auto mb-2 h-px w-6 bg-plum-grey/15" aria-hidden />
                ) : (
                  <p className="mb-1.5 px-3 text-[0.75rem] text-dark-grey/80">{section.title}</p>
                ))}
              <ul className="space-y-0.5">
                {section.items.map(({ href, label, icon: Icon }) => {
                  const on = active(href)
                  const badge = badgeFor(label)
                  const count = countFor(label)
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        onClick={() => setDrawer(false)}
                        title={slim ? label : undefined}
                        aria-current={on ? "page" : undefined}
                        className={cn(
                          "group relative flex h-10 items-center gap-3 rounded-xl text-[0.875rem] transition-colors duration-200",
                          slim ? "justify-center" : "px-3",
                          on ? "bg-ink/[0.06] font-medium text-light-black" : "text-plum-grey hover:bg-ink/[0.04] hover:text-light-black",
                        )}
                      >
                        <span
                          aria-hidden
                          className={cn("absolute start-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-bordeaux transition-opacity", on ? "opacity-100" : "opacity-0")}
                        />
                        <Icon className={cn("size-[1.15rem] shrink-0", on ? "text-bordeaux" : "text-dark-grey group-hover:text-light-black")} strokeWidth={1.5} />
                        {!slim && <span className="flex-1 truncate">{label}</span>}
                        {!slim && count > 0 && <span className="text-[0.75rem] text-dark-grey tabular-nums">{count}</span>}
                        {badge > 0 && (
                          <span
                            className={cn(
                              "grid min-w-5 place-items-center rounded-full bg-bordeaux px-1.5 text-[0.6875rem] leading-5 font-bold text-blush tabular-nums",
                              slim && "absolute end-1 top-0.5 min-w-4 px-1 text-[0.625rem] leading-4",
                            )}
                          >
                            {badge}
                          </span>
                        )}
                      </Link>
                      {label === "Orders" && !slim && on && (
                        <ul className="mt-0.5 ms-[1.35rem] space-y-0.5 border-s border-plum-grey/15 ps-2.5">
                          {ORDER_TABS.map((tab) => {
                            const here = (status ?? "new") === tab.status
                            return (
                              <li key={tab.status}>
                                <Link
                                  href={`${href}?status=${tab.status}`}
                                  onClick={() => setDrawer(false)}
                                  aria-current={here ? "page" : undefined}
                                  className={cn(
                                    "flex h-8 items-center justify-between rounded-lg px-2.5 text-[0.8125rem] transition-colors",
                                    here ? "bg-ink/[0.05] font-medium text-light-black" : "text-dark-grey hover:bg-ink/[0.04] hover:text-light-black",
                                  )}
                                >
                                  {tab.label}
                                  <span className="text-[0.75rem] tabular-nums">{orders[tab.status]}</span>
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
            </div>
          ))}
        </div>

        <div className="space-y-0.5 border-t border-plum-grey/10 p-3">
          <Link
            href="/"
            target="_blank"
            title={slim ? "View site" : undefined}
            className={cn("flex h-10 items-center gap-3 rounded-xl text-[0.875rem] text-plum-grey transition-colors hover:bg-ink/[0.04] hover:text-light-black", slim ? "justify-center" : "px-3")}
          >
            <ExternalLink className="size-[1.1rem] shrink-0 text-dark-grey" strokeWidth={1.5} />
            {!slim && "View site"}
          </Link>
          <button
            type="button"
            onClick={signOut}
            title={slim ? "Sign out" : undefined}
            className={cn("flex h-10 w-full items-center gap-3 rounded-xl text-[0.875rem] text-plum-grey transition-colors hover:bg-[#a3242f]/8 hover:text-[#8f1f2a]", slim ? "justify-center" : "px-3")}
          >
            <LogOut className="size-[1.1rem] shrink-0" strokeWidth={1.5} />
            {!slim && "Sign out"}
          </button>
        </div>
      </nav>
    )
  }

  return (
    <div className="min-h-dvh bg-[#eeeef0] text-light-black m:p-3">
      <div className="flex min-h-dvh rounded-none bg-[#fafafa] m:min-h-[calc(100dvh-1.5rem)] m:rounded-[1.75rem] m:p-2 m:ring-1 m:ring-plum-grey/10">
        {/* Desktop: floating sidebar card */}
        <aside
          className={cn(
            "sticky top-5 hidden h-[calc(100dvh-2.5rem)] shrink-0 overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgb(26_10_14/0.06),0_8px_24px_-12px_rgb(26_10_14/0.12)] ring-1 ring-plum-grey/10 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] m:block",
            collapsed ? "w-[4.25rem]" : "w-60",
          )}
        >
          {sidebar(false)}
        </aside>

        {/* Phones: the sidebar opens as a drawer over a blurred page */}
        <div className={cn("fixed inset-0 z-[9000] m:hidden", drawer ? "pointer-events-auto" : "pointer-events-none")}>
          <div
            aria-hidden
            onClick={() => setDrawer(false)}
            className={cn("absolute inset-0 bg-ink/30 backdrop-blur-[6px] transition-opacity duration-300", drawer ? "opacity-100" : "opacity-0")}
          />
          <aside
            className={cn(
              "absolute inset-y-2 start-2 w-[min(18rem,85vw)] overflow-hidden rounded-2xl bg-white shadow-2xl transition-transform duration-300",
              drawer ? "translate-x-0" : "-translate-x-[110%]",
            )}
          >
            {sidebar(true)}
          </aside>
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-start gap-3 px-4 pt-5 pb-2 m:px-8 m:pt-6">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setDrawer(true)}
              className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl bg-white ring-1 ring-plum-grey/15 m:hidden [&_svg]:size-5"
            >
              <Menu strokeWidth={1.5} />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="font-[family-name:var(--font-display)] text-[1.85rem] leading-tight font-medium text-light-black m:text-[2.35rem]">
                {current?.label ?? "Admin"}
              </h1>
              {current && <p className="mt-0.5 hidden text-sm text-dark-grey s:block">{current.description}</p>}
            </div>
            <AccountMenu name={name} role={role} onSignOut={signOut} />
          </header>
          <main className="flex-1 px-4 pt-4 pb-8 m:px-8">{children}</main>
        </div>
      </div>
    </div>
  )
}

/** Account pill at the top right: name, with Settings, View site and Sign out. */
function AccountMenu({ name, role, onSignOut }: { name: string; role: "ADMIN" | "STAFF"; onSignOut: () => void }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", close)
    document.addEventListener("keydown", close)
    return () => {
      document.removeEventListener("mousedown", close)
      document.removeEventListener("keydown", close)
    }
  }, [open])

  const item = "flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-sm text-plum-grey transition-colors hover:bg-ink/[0.05] hover:text-light-black [&_svg]:size-4"
  return (
    <div ref={box} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex h-10 items-center gap-2 rounded-full bg-white ps-1 pe-2.5 shadow-[0_1px_2px_rgb(26_10_14/0.06)] ring-1 ring-plum-grey/15 transition-shadow hover:shadow-md s:pe-3.5"
      >
        <span className="grid size-8 place-items-center rounded-full bg-ink font-[family-name:var(--font-display)] text-base text-rose-gold">
          {name.slice(0, 1).toUpperCase()}
        </span>
        <span className="hidden text-start leading-tight s:block">
          <span className="block text-sm font-medium">{name}</span>
          <span className="block text-[0.6875rem] text-dark-grey">{role === "ADMIN" ? "Admin" : "Staff"}</span>
        </span>
        <ChevronDown className={cn("size-4 text-dark-grey transition-transform", open && "rotate-180")} strokeWidth={1.5} />
      </button>
      {open && (
        <div role="menu" className="absolute end-0 top-12 z-50 w-52 rounded-xl bg-white p-1.5 shadow-[0_16px_40px_-12px_rgb(26_10_14/0.3)] ring-1 ring-plum-grey/15">
          <Link role="menuitem" href={adminHref("settings")} onClick={() => setOpen(false)} className={item}>
            <Settings strokeWidth={1.5} />
            Settings
          </Link>
          <Link role="menuitem" href="/" target="_blank" onClick={() => setOpen(false)} className={item}>
            <ExternalLink strokeWidth={1.5} />
            View site
          </Link>
          <button role="menuitem" type="button" onClick={onSignOut} className={cn(item, "hover:bg-[#a3242f]/8 hover:text-[#8f1f2a]")}>
            <LogOut strokeWidth={1.5} />
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}
