import type { NextConfig } from "next"

/**
 * Marz backend: an API-only Next.js app (route handlers under app/api). The shop frontend forwards its
 * /api requests here (see frontend/next.config.ts), so browsers only ever talk to the frontend's domain.
 */
const nextConfig: NextConfig = {
  turbopack: { root: process.cwd() },
  poweredByHeader: false,
}

export default nextConfig
