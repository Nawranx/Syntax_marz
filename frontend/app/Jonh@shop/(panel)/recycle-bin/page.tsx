import type { Metadata } from "next"
import { RecycleBin } from "@/components/admin/recycle-bin"
import { getAdminSession } from "@/lib/admin-session"
import { adminFetch } from "@/lib/backend"
import type { BinItem } from "@/lib/shop-types"

export const metadata: Metadata = { title: "Recycle bin" }

export default async function AdminRecycleBinPage() {
  const [{ items, days }, { account }] = await Promise.all([adminFetch<{ items: BinItem[]; days: number }>("/api/admin/trash"), getAdminSession()])
  return <RecycleBin items={items} days={days} canManage={account?.role === "ADMIN"} />
}
