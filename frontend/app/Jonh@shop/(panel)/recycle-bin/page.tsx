import type { Metadata } from "next"
import { RecycleBin } from "@/components/admin/recycle-bin"
import { binItems, purgeExpired, TRASH_DAYS } from "@/lib/trash"

export const metadata: Metadata = { title: "Recycle bin" }

export default async function AdminRecycleBinPage() {
  await purgeExpired()
  return <RecycleBin items={await binItems()} days={TRASH_DAYS} />
}
