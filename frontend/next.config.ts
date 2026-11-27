import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  turbopack: { root: process.cwd() },
  poweredByHeader: false,
  images: { formats: ["image/avif", "image/webp"] },
  // Dev only: let phones and laptops on the same Wi-Fi (192.168.x.x) use the dev server.
  allowedDevOrigins: ["192.168.*.*"],
};
export default nextConfig;
