import { defineConfig } from "prisma/config"
import { directDatabaseUrl } from "./lib/env"

/**
 * Prisma CLI settings. The Neon connection string is read from DATABASE_URL (.env or .env.local) or from
 * this folder's .env (see lib/env.ts); migrations use the direct (non-pooled) connection.
 */
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "bun prisma/seed.ts",
  },
  datasource: {
    url: directDatabaseUrl(),
  },
})
