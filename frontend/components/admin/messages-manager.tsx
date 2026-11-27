"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Eye, Mail, MailOpen, Reply, Trash2 } from "lucide-react"
import { formatDate } from "@/lib/format"
import type { Message } from "@/lib/shop-types"
import { cn } from "@/lib/utils"
import { AdminModal } from "./admin-modal"
import { adminRequest, Badge, ConfirmDelete, IconButton } from "./admin-ui"

type Filter = "all" | "unread" | "read"

/**
 * Messages sent from the Get in touch page: five cards per row on wide screens, unread ones marked in
 * Rose Gold. Opening a message marks it read; it can be marked unread again, answered by email or deleted.
 */
export function MessagesManager({ messages }: { messages: Message[] }) {
  const router = useRouter()
  const [filter, setFilter] = useState<Filter>("all")
  const [openId, setOpenId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Message | null>(null)
  const [readState, setReadState] = useState<Record<string, boolean>>({})

  const isRead = (m: Message) => readState[m.id] ?? m.read
  const unread = messages.filter((m) => !isRead(m)).length
  const shown = messages.filter((m) => (filter === "all" ? true : filter === "unread" ? !isRead(m) : isRead(m)))
  const open = messages.find((m) => m.id === openId) ?? null

  const setRead = async (message: Message, read: boolean) => {
    setReadState((s) => ({ ...s, [message.id]: read }))
    try {
      await adminRequest(`/api/admin/messages/${message.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ read }),
      })
      router.refresh()
    } catch {
      setReadState((s) => ({ ...s, [message.id]: !read }))
    }
  }

  const view = (message: Message) => {
    setOpenId(message.id)
    if (!isRead(message)) setRead(message, true)
  }

  const tabs: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: "All", count: messages.length },
    { id: "unread", label: "Unread", count: unread },
    { id: "read", label: "Read", count: messages.length - unread },
  ]

  return (
    <>
      <div role="tablist" aria-label="Filter messages" className="mb-6 flex flex-wrap gap-2 border-b border-grey/40 pb-4">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={filter === tab.id}
            onClick={() => setFilter(tab.id)}
            className={cn("btn btn-filled text-[0.6875rem] [--btn-height:2.25rem] [--padding:1rem]", filter === tab.id ? "btn-dark" : "btn-light")}
          >
            {tab.label}
            <span className="ms-1 opacity-70">{tab.count}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="grid place-items-center rounded-2xl border-2 border-dashed border-grey/60 px-6 py-16 text-center text-sm text-dark-grey">
          <Mail className="mb-3 size-8 text-grey" strokeWidth={1.25} />
          {messages.length === 0 ? "No messages yet. Messages sent from the Get in touch page appear here." : "No messages here."}
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 xs:grid-cols-2 m:grid-cols-3 l:grid-cols-4 xl:grid-cols-5">
          {shown.map((message) => {
            const read = isRead(message)
            return (
              <li
                key={message.id}
                className={cn(
                  "relative flex flex-col overflow-hidden rounded-2xl p-4 ring-1 transition-shadow hover:shadow-[0_18px_40px_-22px_rgb(26_10_14/0.45)]",
                  read ? "bg-surface/70 ring-grey/40" : "bg-white ring-rose-gold/70",
                )}
              >
                {!read && <span aria-hidden className="absolute inset-y-0 start-0 w-1 bg-rose-gold" />}
                <div className="mb-2 flex items-start justify-between gap-2">
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold uppercase", read ? "bg-dusk-mauve/30 text-plum-grey" : "bg-ink text-rose-gold")}>
                    {message.name.slice(0, 1)}
                  </span>
                  {read ? <Badge tone="muted">Read</Badge> : <Badge tone="gold">New</Badge>}
                </div>
                <p className={cn("truncate text-sm", read ? "font-medium text-dark-grey" : "font-bold text-light-black")}>{message.name}</p>
                <p className="truncate text-xs text-dark-grey">{message.email}</p>
                <p className={cn("mt-2 line-clamp-3 text-sm", read ? "text-dark-grey" : "text-light-black")}>{message.message}</p>
                <p className="mt-3 text-[0.6875rem] text-dark-grey">{formatDate(message.createdAt)}</p>
                <div className="mt-3 flex justify-end gap-1.5 border-t border-grey/30 pt-3">
                  <IconButton label={`View the message from ${message.name}`} onClick={() => view(message)}>
                    <Eye strokeWidth={1.5} />
                  </IconButton>
                  <IconButton label={read ? "Mark as unread" : "Mark as read"} onClick={() => setRead(message, !read)}>
                    {read ? <Mail strokeWidth={1.5} /> : <MailOpen strokeWidth={1.5} />}
                  </IconButton>
                  <IconButton label={`Delete the message from ${message.name}`} danger onClick={() => setDeleting(message)}>
                    <Trash2 strokeWidth={1.5} />
                  </IconButton>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <AdminModal
        open={open !== null}
        onOpenChange={(next) => !next && setOpenId(null)}
        title={open ? `Message from ${open.name}` : "Message"}
        description={open ? formatDate(open.createdAt) : undefined}
        footer={
          open && (
            <>
              <button
                type="button"
                onClick={() => {
                  setRead(open, false)
                  setOpenId(null)
                }}
                className="btn btn-filled btn-light gap-2 text-xs [&_svg]:size-4"
              >
                <Mail strokeWidth={1.5} />
                Mark unread
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeleting(open)
                  setOpenId(null)
                }}
                className="btn btn-filled btn-light gap-2 text-xs text-[#8f1f2a] [&_svg]:size-4"
              >
                <Trash2 strokeWidth={1.5} />
                Delete
              </button>
              <a
                href={`mailto:${open.email}?subject=${encodeURIComponent("Re: your message to Marz")}`}
                className="btn btn-filled btn-dark gap-2 text-xs [&_svg]:size-4"
              >
                <Reply strokeWidth={1.5} />
                Reply by email
              </a>
            </>
          )
        }
      >
        {open && (
          <div className="grid gap-4">
            <dl className="grid gap-x-6 gap-y-2 rounded-xl bg-surface p-4 text-sm s:grid-cols-[auto_1fr]">
              <dt className="font-bold">Name</dt>
              <dd>{open.name}</dd>
              <dt className="font-bold">Email</dt>
              <dd className="break-all">
                <a href={`mailto:${open.email}`} className="text-accent underline-offset-4 hover:underline">
                  {open.email}
                </a>
              </dd>
            </dl>
            <p className="text-[0.9375rem] leading-relaxed whitespace-pre-wrap text-light-black">{open.message}</p>
          </div>
        )}
      </AdminModal>

      <ConfirmDelete
        open={deleting !== null}
        onOpenChange={(next) => !next && setDeleting(null)}
        title="Delete this message?"
        text={deleting ? `The message from ${deleting.name} is removed. It goes to the Recycle bin, where you can restore it for 30 days.` : ""}
        confirmLabel="Move to bin"
        busyLabel="Moving…"
        onConfirm={async () => {
          if (!deleting) return
          await adminRequest(`/api/admin/messages/${deleting.id}`, { method: "DELETE" })
          router.refresh()
        }}
      />
    </>
  )
}
