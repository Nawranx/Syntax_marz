import "server-only"
import { PrismaNeon } from "@prisma/adapter-neon"
import { databaseUrl } from "@/lib/backend-env"
import { PrismaClient } from "@/lib/generated/prisma/client"

/**
 * Prisma client for the Neon database (through Neon's serverless driver; the pooled connection string is
 * fine here). One client per server process: in development it survives hot reloads.
 */
function createClient() {
  const connectionString = databaseUrl()
  if (!connectionString) throw new Error("No database connection: set DATABASE_URL (frontend .env or backend/.env).")
  return new PrismaClient({ adapter: new PrismaNeon({ connectionString }) })
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

export const db = globalForPrisma.prisma ?? createClient()

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db

/** Prisma Decimal (or null) as a plain number. */
export const toNumber = (value: { toString(): string } | null | undefined) => (value == null ? 0 : Number(value.toString()))
