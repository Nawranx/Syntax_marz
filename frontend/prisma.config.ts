import { defineConfig } from "prisma/config"
import { directDatabaseUrl } from "./lib/backend-env"

/**
 * Prisma CLI settings. The Neon connection string is read from DATABASE_URL (frontend .env) or from
 * ../backend/.env (see lib/backend-env.ts); migrations use the direct (non-pooled) connection.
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
