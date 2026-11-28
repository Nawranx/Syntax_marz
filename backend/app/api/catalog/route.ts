import { failFrom } from "@/lib/admin-api"
import { catalogData } from "@/lib/catalog"

/** The shop's collections, products and videos (public; the frontend caches it and is told when it changes). */
export async function GET() {
  try {
    return Response.json(await catalogData(), { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    return failFrom(error)
  }
}
