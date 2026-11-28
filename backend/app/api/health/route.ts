import { db } from "@/lib/db"

/** Health check: the API is up and the database answers. */
export async function GET() {
  try {
    await db.$queryRaw`select 1`
    return Response.json({ ok: true, database: "ok" })
  } catch {
    return Response.json({ ok: false, database: "unreachable" }, { status: 503 })
  }
}
