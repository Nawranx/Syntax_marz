import type { Metadata } from "next"
import { MessagesManager } from "@/components/admin/messages-manager"
import { db } from "@/lib/db"

export const metadata: Metadata = { title: "Messages" }

export default async function AdminMessagesPage() {
  const rows = await db.message.findMany({ where: { deletedAt: null }, orderBy: { createdAt: "desc" } })
  const messages = rows.map((m) => ({ id: m.id, name: m.name, email: m.email, message: m.message, read: m.read, createdAt: m.createdAt.toISOString() }))
  return <MessagesManager messages={messages} />
}
