"use client"

import { useEffect, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { ArrowDown, ArrowUp, ExternalLink, Eye, HelpCircle, Pencil, Plus, Trash2 } from "lucide-react"
import { formatDate } from "@/lib/format"
import type { Faq, Policy } from "@/lib/shop-types"
import { cn } from "@/lib/utils"
import { AdminModal } from "./admin-modal"
import { adminRequest, ConfirmDelete, ErrorNote, IconButton } from "./admin-ui"

type Tab = "faq" | Policy["id"]

/** Send JSON to the API; field errors come back in `errors`. */
async function send(url: string, method: string, body: unknown) {
  const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
  const data = await response.json().catch(() => ({}))
  return response.ok ? null : { message: (data.error as string) || "Something went wrong.", errors: (data.errors as Record<string, string>) ?? {} }
}

/**
 * FAQ (admin and staff): the questions on the Help page as cards, four per row, to add, view, edit, reorder
 * or move to the recycle bin (an admin can restore them); plus the privacy policy and terms on the same page.
 */
export function FaqManager({ faqs, policies, helpUrl }: { faqs: Faq[]; policies: Policy[]; helpUrl: string }) {
  const router = useRouter()
  const [tab, setTab] = useState<Tab>("faq")
  const [editing, setEditing] = useState<Faq | "new" | null>(null)
  const [viewing, setViewing] = useState<Faq | null>(null)
  const [deleting, setDeleting] = useState<Faq | null>(null)
  const [notice, setNotice] = useState("")

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(""), 4000)
    return () => clearTimeout(timer)
  }, [notice])

  const move = async (faq: Faq, direction: "up" | "down") => {
    await adminRequest(`/api/admin/faqs/${faq.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ move: direction }) })
    router.refresh()
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "faq", label: `Questions ${faqs.length}` },
    ...policies.map((p) => ({ id: p.id, label: p.title })),
  ]

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-grey/40 pb-4">
        <div role="tablist" aria-label="Help page sections" className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn("btn btn-filled text-[0.6875rem] [--btn-height:2.25rem] [--padding:1rem]", tab === t.id ? "btn-dark" : "btn-light")}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={helpUrl} target="_blank" className="btn btn-filled btn-light gap-2 text-xs [&_svg]:size-4">
            <ExternalLink strokeWidth={1.5} />
            View Help page
          </a>
          {tab === "faq" && (
            <button type="button" onClick={() => setEditing("new")} className="btn btn-filled btn-dark gap-2 text-xs [&_svg]:size-4">
              <Plus strokeWidth={2} />
              Add question
            </button>
          )}
        </div>
      </div>

      {notice && <p role="status" className="mb-5 rounded-lg bg-[#2f6b45]/10 px-3 py-2 text-sm text-[#24553a]">{notice}</p>}

      {tab === "faq" ? (
        faqs.length === 0 ? (
          <div className="grid place-items-center rounded-2xl border-2 border-dashed border-grey/60 px-6 py-16 text-center text-sm text-dark-grey">
            <HelpCircle className="mb-3 size-8 text-grey" strokeWidth={1.25} />
            <p className="mb-4">No questions yet.</p>
            <button type="button" onClick={() => setEditing("new")} className="btn btn-filled btn-dark gap-2 text-xs [&_svg]:size-4">
              <Plus strokeWidth={2} />
              Add the first question
            </button>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-4 s:grid-cols-2 l:grid-cols-4">
            {faqs.map((faq, i) => (
              <li key={faq.id} className="flex flex-col rounded-2xl bg-white p-4 ring-1 ring-grey/40 transition-shadow hover:shadow-[0_18px_40px_-22px_rgb(26_10_14/0.45)]">
                <span className="mb-2 grid size-8 place-items-center rounded-full bg-ink font-[family-name:var(--font-display)] text-base text-rose-gold">{i + 1}</span>
                <p className="line-clamp-2 font-bold">{faq.question}</p>
                <p className="mt-1 line-clamp-4 text-sm text-dark-grey">{faq.answer}</p>
                <div className="mt-auto flex items-center justify-between gap-1 border-t border-grey/30 pt-3">
                  <div className="flex gap-1">
                    <IconButton label="Move up" onClick={() => i > 0 && move(faq, "up")}>
                      <ArrowUp strokeWidth={1.5} />
                    </IconButton>
                    <IconButton label="Move down" onClick={() => i < faqs.length - 1 && move(faq, "down")}>
                      <ArrowDown strokeWidth={1.5} />
                    </IconButton>
                  </div>
                  <div className="flex gap-1">
                    <IconButton label={`View “${faq.question}”`} onClick={() => setViewing(faq)}>
                      <Eye strokeWidth={1.5} />
                    </IconButton>
                    <IconButton label={`Edit “${faq.question}”`} onClick={() => setEditing(faq)}>
                      <Pencil strokeWidth={1.5} />
                    </IconButton>
                    <IconButton label={`Delete “${faq.question}”`} danger onClick={() => setDeleting(faq)}>
                      <Trash2 strokeWidth={1.5} />
                    </IconButton>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )
      ) : (
        <PolicyEditor key={tab} policy={policies.find((p) => p.id === tab)!} onSaved={() => (setNotice("Saved. The Help page is updated."), router.refresh())} />
      )}

      <AdminModal
        open={viewing !== null}
        onOpenChange={(open) => !open && setViewing(null)}
        title={viewing?.question ?? "Question"}
        footer={
          <>
            <button type="button" onClick={() => setViewing(null)} className="btn btn-filled btn-light text-xs">
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(viewing)
                setViewing(null)
              }}
              className="btn btn-filled btn-dark gap-2 text-xs [&_svg]:size-4"
            >
              <Pencil strokeWidth={1.5} />
              Edit
            </button>
          </>
        }
      >
        <p className="text-sm leading-relaxed whitespace-pre-line text-dark-grey">{viewing?.answer}</p>
      </AdminModal>

      <FaqModal
        faq={editing}
        onClose={() => setEditing(null)}
        onSaved={(added) => {
          setNotice(added ? "Question added to the Help page." : "Question saved.")
          router.refresh()
        }}
      />

      <ConfirmDelete
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this question?"
        text={`“${deleting?.question ?? ""}” is removed from the Help page. It goes to the Recycle bin, where an admin can restore it for 30 days.`}
        confirmLabel="Move to bin"
        busyLabel="Moving…"
        onConfirm={async () => {
          if (!deleting) return
          await adminRequest(`/api/admin/faqs/${deleting.id}`, { method: "DELETE" })
          setNotice("Question moved to the Recycle bin.")
          router.refresh()
        }}
      />
    </>
  )
}

function Field({ label, error, hint, children }: { label: string; error?: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-sm font-bold">{label}</span>
      {children}
      {error ? <span className="text-xs text-[#7d1a23]">{error}</span> : hint ? <span className="text-xs text-dark-grey">{hint}</span> : null}
    </label>
  )
}

/** Add or edit one question: title (the question) and text (the answer). */
function FaqModal({ faq, onClose, onSaved }: { faq: Faq | "new" | null; onClose: () => void; onSaved: (added: boolean) => void }) {
  const [question, setQuestion] = useState("")
  const [answer, setAnswer] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const key = faq === null ? null : faq === "new" ? "new" : faq.id
  const [openedFor, setOpenedFor] = useState<string | null>(null)
  if (key !== openedFor) {
    setOpenedFor(key)
    setQuestion(faq && faq !== "new" ? faq.question : "")
    setAnswer(faq && faq !== "new" ? faq.answer : "")
    setErrors({})
    setError("")
  }
  const adding = faq === "new"

  const save = async () => {
    setBusy(true)
    const failed = adding
      ? await send("/api/admin/faqs", "POST", { question, answer })
      : await send(`/api/admin/faqs/${(faq as Faq).id}`, "PATCH", { question, answer })
    setBusy(false)
    if (failed) {
      setError(failed.message)
      setErrors(failed.errors)
      return
    }
    onSaved(adding)
    onClose()
  }

  return (
    <AdminModal
      open={faq !== null}
      onOpenChange={(open) => !open && !busy && onClose()}
      title={adding ? "Add a question" : "Edit question"}
      description="Shown on the Help page, in the FAQ section."
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-filled btn-light text-xs">
            Cancel
          </button>
          <button type="button" disabled={busy} onClick={save} className="btn btn-filled btn-dark text-xs disabled:opacity-60">
            {busy ? "Saving…" : adding ? "Add question" : "Save changes"}
          </button>
        </>
      }
    >
      <div className="grid gap-4">
        <Field label="Title (the question)" error={errors.question}>
          <input value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={200} autoFocus className="field" placeholder="e.g. How long does delivery take?" />
        </Field>
        <Field label="Text (the answer)" error={errors.answer} hint={`${answer.length} / 4000`}>
          <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} maxLength={4000} rows={6} className="field resize-y py-3" />
        </Field>
        <ErrorNote>{!Object.keys(errors).length ? error : ""}</ErrorNote>
      </div>
    </AdminModal>
  )
}

/** Edit the privacy policy or the terms: a title and the text ("## " starts a section). */
function PolicyEditor({ policy, onSaved }: { policy: Policy; onSaved: () => void }) {
  const [title, setTitle] = useState(policy.title)
  const [body, setBody] = useState(policy.body)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const changed = title !== policy.title || body !== policy.body

  const save = async () => {
    setBusy(true)
    setError("")
    const failed = await send("/api/admin/policies", "PATCH", { id: policy.id, title, body })
    setBusy(false)
    if (failed) return setError(failed.errors.title || failed.message)
    onSaved()
  }

  return (
    <section className="grid max-w-4xl gap-4 rounded-2xl bg-white p-5 ring-1 ring-grey/40 m:p-6">
      <Field label="Title">
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className="field" />
      </Field>
      <Field
        label="Text"
        hint={
          <>
            Start each section with <code className="font-bold text-light-black">## </code> and its heading on its own line; each becomes a card on the Help page.
            Leave a blank line between paragraphs.{policy.updatedAt ? ` Last saved ${formatDate(policy.updatedAt)}.` : ""}
          </>
        }
      >
        <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={30000} rows={18} className="field resize-y py-3 font-mono text-sm leading-relaxed" />
      </Field>
      <ErrorNote>{error}</ErrorNote>
      <div>
        <button type="button" disabled={busy || !changed} onClick={save} className="btn btn-filled btn-dark text-xs disabled:opacity-50">
          {busy ? "Saving…" : "Save"}
        </button>
      </div>
    </section>
  )
}
