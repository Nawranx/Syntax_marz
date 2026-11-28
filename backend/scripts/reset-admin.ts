// Resets the admin sign-in to ADMIN_EMAIL / ADMIN_PASSWORD from .env (for a forgotten password).
// Run in the frontend folder: bun run admin:reset
import { randomBytes, scryptSync } from "node:crypto"
import { PrismaNeon } from "@prisma/adapter-neon"
import { databaseUrl } from "../lib/env"
import { PrismaClient } from "../lib/generated/prisma/client"

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
const password = process.env.ADMIN_PASSWORD?.trim()
if (!email || !password) {
  console.log("Set ADMIN_EMAIL and ADMIN_PASSWORD in frontend/.env first.")
  process.exit(1)
}
const db = new PrismaClient({ adapter: new PrismaNeon({ connectionString: databaseUrl() }) })
const salt = randomBytes(16).toString("hex")
const passwordHash = scryptSync(password, salt, 64).toString("hex")
const existing = await db.admin.findFirst({ orderBy: { createdAt: "asc" } })
if (existing) await db.admin.update({ where: { id: existing.id }, data: { email, passwordHash, salt } })
else await db.admin.create({ data: { name: email.split("@")[0] || "Admin", email, passwordHash, salt } })
await db.$disconnect()
console.log(`The admin can now sign in as ${email} with the password from .env. Other devices are signed out.`)
