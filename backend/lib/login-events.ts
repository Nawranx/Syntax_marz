import { db } from "@/lib/db"
import { sendLoginAlert } from "@/lib/mailer"

/** Device and browser from the browser's user agent, in plain words ("Windows computer", "Chrome 131"). */
export function describeAgent(ua: string) {
  const device = /iPad/.test(ua)
    ? "iPad"
    : /iPhone/.test(ua)
      ? "iPhone"
      : /Android/.test(ua)
        ? /Mobile/.test(ua)
          ? "Android phone"
          : "Android tablet"
        : /Windows/.test(ua)
          ? "Windows computer"
          : /Macintosh|Mac OS X/.test(ua)
            ? "Mac"
            : /CrOS/.test(ua)
              ? "Chromebook"
              : /Linux/.test(ua)
                ? "Linux computer"
                : "Unknown device"
  const match =
    ua.match(/Edg\/(\d+)/) ? ["Edge", ua.match(/Edg\/(\d+)/)![1]] :
    ua.match(/OPR\/(\d+)/) ? ["Opera", ua.match(/OPR\/(\d+)/)![1]] :
    ua.match(/Firefox\/(\d+)/) ? ["Firefox", ua.match(/Firefox\/(\d+)/)![1]] :
    ua.match(/Chrome\/(\d+)/) ? ["Chrome", ua.match(/Chrome\/(\d+)/)![1]] :
    ua.match(/Version\/(\d+).*Safari/) ? ["Safari", ua.match(/Version\/(\d+)/)![1]] :
    null
  return { device, browser: match ? `${match[0]} ${match[1]}` : "Unknown browser" }
}

/** The visitor's IP address (first one in X-Forwarded-For, set by the hosting and the frontend's proxy). */
export function clientIp(headers: Headers) {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  const ip = forwarded || headers.get("x-real-ip")?.trim() || ""
  if (!ip || ip === "::1" || ip === "127.0.0.1" || ip === "::ffff:127.0.0.1") return ip ? `${ip} (this computer)` : "Unknown"
  return ip
}

/** City, region and country from the hosting network's headers (Vercel), when present. */
function placeFrom(headers: Headers) {
  const get = (name: string) => {
    const value = headers.get(name)
    try {
      return value ? decodeURIComponent(value) : ""
    } catch {
      return value ?? ""
    }
  }
  return [get("x-vercel-ip-city"), get("x-vercel-ip-country-region"), get("x-vercel-ip-country")].filter(Boolean).join(", ")
}

type Coords = { latitude?: unknown; longitude?: unknown; accuracy?: unknown } | null | undefined

/** Save a sign-in and email the person about it (never blocks the sign-in if the email fails). */
export async function recordLogin(user: { id: string; name: string; email: string }, headers: Headers, coords: Coords) {
  const userAgent = (headers.get("user-agent") ?? "").slice(0, 400)
  const { device, browser } = describeAgent(userAgent)
  const lat = Number(coords?.latitude)
  const lon = Number(coords?.longitude)
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180
  const event = await db.loginEvent.create({
    data: {
      adminId: user.id,
      ip: clientIp(headers),
      device,
      browser,
      userAgent,
      place: placeFrom(headers),
      latitude: hasCoords ? lat : null,
      longitude: hasCoords ? lon : null,
      accuracy: hasCoords && Number.isFinite(Number(coords?.accuracy)) ? Number(coords?.accuracy) : null,
    },
  })
  await sendLoginAlert(user.email, user.name, event).catch(() => false)
  return event
}
