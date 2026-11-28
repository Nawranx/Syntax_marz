/**
 * Backend settings: process.env (which Next fills from .env and .env.local) first, then this folder's .env
 * read directly, which this app never changes. Reading the file as well understands lines Next skips (a
 * line holding only a postgres:// URL) and lower-case names. These values are secrets: they stay here.
 *
 * Names understood in .env (case-insensitive), with the standard name first:
 *   DATABASE_URL           Neon PostgreSQL connection string (a line holding only a postgres:// URL works too)
 *   SMTP_USER  / email         Gmail address that sends order emails
 *   SMTP_PASS  / app_password  Google App Password
 *   SMTP_PORT  / port          optional, default 465
 *   CLOUDINARY_CLOUD_NAME / NAME
 *   CLOUDINARY_API_KEY    / API
 *   CLOUDINARY_API_SECRET / API_SECTER_KEYS (or API_SECRET_KEYS)
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

type Values = Record<string, string>

let cached: Values | null = null

function backendFile(): Values {
  if (cached) return cached
  const values: Values = {}
  try {
    const text = readFileSync(join(process.cwd(), ".env"), "utf8")
    for (const raw of text.split(/\r?\n/)) {
      const line = raw.trim()
      if (!line || line.startsWith("#")) continue
      // A bare connection string on its own line.
      if (/^postgres(ql)?:\/\//i.test(line)) {
        values.database_url ??= line.replace(/^(["'])(.*)\1$/, "$2")
        continue
      }
      const match = line.match(/^([A-Za-z_][\w.-]*)\s*=\s*(.*)$/)
      if (match) values[match[1].toLowerCase()] = match[2].trim().replace(/^(["'])(.*)\1$/, "$2")
    }
  } catch {
    // No .env file (e.g. on Vercel): only process.env is used.
  }
  cached = values
  return values
}

/** First non-empty value: process.env names, then names in the .env file. */
function pick(envNames: string[], backendNames: string[]) {
  for (const name of envNames) {
    const value = process.env[name]?.trim()
    if (value) return value
  }
  const file = backendFile()
  for (const name of backendNames) {
    const value = file[name.toLowerCase()]?.trim()
    if (value) return value
  }
  return ""
}

/** Neon connection string (pooled is fine at runtime). */
export function databaseUrl() {
  return pick(["DATABASE_URL"], ["DATABASE_URL"])
}

/** Direct (non-pooled) Neon connection for migrations: the same URL without "-pooler" in the host. */
export function directDatabaseUrl() {
  const direct = pick(["DIRECT_URL", "DATABASE_URL_UNPOOLED"], ["DIRECT_URL", "DATABASE_URL_UNPOOLED"])
  return direct || databaseUrl().replace(/-pooler(?=\.)/, "")
}

export function smtpSettings() {
  return {
    user: pick(["SMTP_USER"], ["SMTP_USER", "email"]),
    pass: pick(["SMTP_PASS"], ["SMTP_PASS", "app_password"]).replace(/\s+/g, ""),
    host: pick(["SMTP_HOST"], ["SMTP_HOST", "host"]) || "smtp.gmail.com",
    port: Number(pick(["SMTP_PORT"], ["SMTP_PORT", "port"])) || 465,
    to: pick(["ORDER_NOTIFY_EMAIL"], ["ORDER_NOTIFY_EMAIL"]),
  }
}

export function cloudinarySettings() {
  return {
    cloudName: pick(["CLOUDINARY_CLOUD_NAME"], ["CLOUDINARY_CLOUD_NAME", "NAME"]),
    apiKey: pick(["CLOUDINARY_API_KEY"], ["CLOUDINARY_API_KEY", "API"]),
    apiSecret: pick(["CLOUDINARY_API_SECRET"], ["CLOUDINARY_API_SECRET", "API_SECTER_KEYS", "API_SECRET_KEYS", "API_SECRET"]),
  }
}

/** The shop frontend, told to refresh its cached pages after every change (REVALIDATE_SECRET proves it is us). */
export function frontendSettings() {
  return {
    url: pick(["FRONTEND_URL"], ["FRONTEND_URL"]).replace(/\/+$/, ""),
    secret: pick(["REVALIDATE_SECRET"], ["REVALIDATE_SECRET"]),
  }
}

/** The dashboard sign-in page on the shop frontend (linked in welcome emails). */
export function adminLoginUrl() {
  const path = (process.env.ADMIN_PATH?.trim() || "/Jonh@shop").replace(/\/+$/, "")
  return `${frontendSettings().url || "http://localhost:3000"}${path}/login`
}

/** A page of the dashboard on the shop frontend, e.g. adminUrl("orders?status=new") (links in emails). */
export function adminUrl(path = "") {
  const base = (process.env.ADMIN_PATH?.trim() || "/Jonh@shop").replace(/\/+$/, "")
  return `${frontendSettings().url || "http://localhost:3000"}${base}${path ? `/${path.replace(/^\/+/, "")}` : ""}`
}
