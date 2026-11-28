import type { NextConfig } from "next";

/** The separate backend (backend/ folder). */
const BACKEND_URL = (process.env.BACKEND_URL?.trim() || "http://localhost:4000").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  turbopack: { root: process.cwd() },
  poweredByHeader: false,
  images: { formats: ["image/avif", "image/webp"] },
  // Dev only: let phones and laptops on the same Wi-Fi (192.168.x.x) use the dev server.
  allowedDevOrigins: ["192.168.*.*"],
  // Every /api request this site doesn't answer itself (only /api/revalidate) goes to the backend, so the
  // browser only ever talks to this domain and the admin session cookie stays on it.
  async rewrites() {
    return { beforeFiles: [], afterFiles: [], fallback: [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }] };
  },
};
export default nextConfig;
