import type { Metadata } from "next"
import { RecycleBin } from "@/components/admin/recycle-bin"
import { adminFetch } from "@/lib/backend"
import type { BinItem } from "@/lib/shop-types"

export const metadata: Metadata = { title: "Recycle bin" }

export default async function AdminRecycleBinPage() {
  const { items, days } = await adminFetch<{ items: BinItem[]; days: number }>("/api/admin/trash")
  return <RecycleBin items={items} days={days} />
}
