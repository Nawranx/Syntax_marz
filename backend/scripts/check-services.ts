// Checks the database and Cloudinary connections without printing any secret.
import { neon } from "@neondatabase/serverless"
import { v2 as cloudinary } from "cloudinary"
import { cloudinarySettings, databaseUrl } from "../lib/env"

const url = databaseUrl()
if (!url) console.log("Database: no connection string found")
else {
  try {
    const sql = neon(url)
    const [row] = await sql`select current_database() as db, version() as v`
    const tables = await sql`select count(*)::int as n from information_schema.tables where table_schema = 'public'`
    console.log("Database OK:", row.db, "·", String(row.v).split(" ").slice(0, 2).join(" "), "· public tables:", tables[0].n)
  } catch (e) {
    console.log("Database FAILED:", (e as Error).message.slice(0, 160))
  }
}

const c = cloudinarySettings()
console.log("Cloudinary settings found:", { cloudName: Boolean(c.cloudName), apiKey: /^\d+$/.test(c.apiKey) ? "numeric" : Boolean(c.apiKey), apiSecret: Boolean(c.apiSecret) })
if (c.cloudName && c.apiKey && c.apiSecret) {
  cloudinary.config({ cloud_name: c.cloudName, api_key: c.apiKey, api_secret: c.apiSecret, secure: true })
  try {
    const r = await cloudinary.api.ping()
    console.log("Cloudinary OK:", r.status)
  } catch (e) {
    const err = e as { error?: { message?: string; http_code?: number }; message?: string }
    console.log("Cloudinary FAILED:", err.error?.http_code, (err.error?.message ?? err.message ?? "").slice(0, 160))
  }
}
