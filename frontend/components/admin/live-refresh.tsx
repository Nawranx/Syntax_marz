"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

/** How often the page reloads its data from the database. */
const EVERY_SECONDS = 15

/**
 * Keeps a dashboard page live: its data is fetched again every few seconds (and when you come back to the
 * tab), with a "Live" dot and the time of the last update.
 */
export function LiveRefresh() {
  const router = useRouter()
  const [updated, setUpdated] = useState<Date | null>(null)

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible") return
      router.refresh()
      setUpdated(new Date())
    }
    const timer = window.setInterval(refresh, EVERY_SECONDS * 1000)
    document.addEventListener("visibilitychange", refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", refresh)
    }
  }, [router])

  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs text-dark-grey ring-1 ring-grey/40">
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#2f9e5b] opacity-60" />
        <span className="relative inline-flex size-2 rounded-full bg-[#2f9e5b]" />
      </span>
      Live{updated ? ` · updated ${updated.toLocaleTimeString("en-LK", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : ` · every ${EVERY_SECONDS}s`}
    </span>
  )
}
