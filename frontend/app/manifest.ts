import type { MetadataRoute } from "next"
import { BRAND } from "@/brand/brand"
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site"

/** Web app manifest. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    short_name: SITE_NAME,
    name: `${SITE_NAME} Watches`,
    description: SITE_DESCRIPTION,
    icons: [
      { src: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
      { src: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    theme_color: BRAND.colors.ink,
    background_color: BRAND.colors.ink,
  }
}
