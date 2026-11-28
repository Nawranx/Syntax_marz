import type { Metadata } from "next"
import { MessagesManager } from "@/components/admin/messages-manager"
import { adminFetch } from "@/lib/backend"
import type { Message } from "@/lib/shop-types"

export const metadata: Metadata = { title: "Messages" }

export default async function AdminMessagesPage() {
  const { messages } = await adminFetch<{ messages: Message[] }>("/api/admin/messages")
  return <MessagesManager messages={messages} />
}
