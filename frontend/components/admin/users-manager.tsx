"use client"

import { useState, type FormEvent, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { Check, Copy, Eye, KeyRound, MailCheck, MailWarning, Pencil, Shield, Trash2, UserPlus, UserRound } from "lucide-react"
import { formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"
import { AdminModal } from "./admin-modal"
import { adminRequest, ConfirmDelete, ErrorNote, IconButton } from "./admin-ui"

export type Role = "ADMIN" | "STAFF"
export type DashboardUser = { id: string; name: string; email: string; role: Role; isYou: boolean; lastLoginAt: string | null; createdAt: string }

const ROLE_INFO: Record<Role, { label: string; text: string }> = {
  ADMIN: { label: "Admin", text: "Full access, including Users and restoring or deleting for good in the recycle bin." },
  STAFF: { label: "Staff", text: "Orders, products, media, messages, FAQ and contact. No Users page; can't restore or delete for good." },
}

/** Send a form to the users API; field errors come back in `errors`. */
async function send<T>(url: string, method: string, body?: unknown): Promise<{ data?: T; message?: string; errors?: Record<string, string> }> {
  const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined })
  const data = await response.json().catch(() => ({}))
  return response.ok ? { data } : { message: data.error || "Something went wrong.", errors: data.errors ?? {} }
}

/**
 * Users (admins only): everyone who can sign in, as cards (up to six per row). Invite someone with a role;
 * the system makes their password, shows it once to copy, and emails them a welcome with the sign-in link.
 */
export function UsersManager({ users }: { users: DashboardUser[] }) {
  const router = useRouter()
  const [inviting, setInviting] = useState(false)
  const [viewing, setViewing] = useState<DashboardUser | null>(null)
  const [editing, setEditing] = useState<DashboardUser | null>(null)
  const [resetting, setResetting] = useState<DashboardUser | null>(null)
  const [deleting, setDeleting] = useState<DashboardUser | null>(null)
  const admins = users.filter((u) => u.role === "ADMIN").length

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-dark-grey">
          {users.length} {users.length === 1 ? "person" : "people"} · {admins} {admins === 1 ? "admin" : "admins"} · {users.length - admins} staff
        </p>
        <button type="button" onClick={() => setInviting(true)} className="btn btn-filled btn-dark gap-2 text-xs [&_svg]:size-4">
          <UserPlus strokeWidth={1.75} />
          Invite
        </button>
      </div>

      <ul className="grid grid-cols-1 gap-4 xs:grid-cols-2 m:grid-cols-3 l:grid-cols-4 xl:grid-cols-5 xxl:grid-cols-6">
        {users.map((user) => (
          <li key={user.id} className="flex flex-col rounded-2xl bg-white p-4 ring-1 ring-grey/40 transition-shadow hover:shadow-[0_18px_40px_-22px_rgb(26_10_14/0.45)]">
            <div className="mb-3 flex items-start justify-between gap-2">
              <Avatar user={user} />
              <div className="flex flex-wrap justify-end gap-1">
                <RoleBadge role={user.role} />
                {user.isYou && <span className="rounded-full bg-another-light-grey px-2 py-0.5 text-[0.6875rem] font-bold text-dark-grey">You</span>}
              </div>
            </div>
            <p className="truncate font-bold">{user.name}</p>
            <p className="truncate text-xs text-dark-grey">{user.email}</p>
            <p className="mt-1 text-xs text-dark-grey">{user.lastLoginAt ? `Last sign-in ${formatDate(user.lastLoginAt)}` : "Hasn't signed in yet"}</p>
            <div className="mt-auto flex justify-between gap-1 border-t border-grey/30 pt-3">
              <IconButton label={`View ${user.name}`} onClick={() => setViewing(user)}>
                <Eye strokeWidth={1.5} />
              </IconButton>
              <IconButton label={`Edit ${user.name}`} onClick={() => setEditing(user)}>
                <Pencil strokeWidth={1.5} />
              </IconButton>
              <IconButton label={`Resend password to ${user.name}`} onClick={() => setResetting(user)}>
                <KeyRound strokeWidth={1.5} />
              </IconButton>
              {!user.isYou && (
                <IconButton label={`Remove ${user.name}`} danger onClick={() => setDeleting(user)}>
                  <Trash2 strokeWidth={1.5} />
                </IconButton>
              )}
            </div>
          </li>
        ))}
      </ul>

      <InviteModal open={inviting} onClose={() => setInviting(false)} onDone={() => router.refresh()} />

      <AdminModal
        open={viewing !== null}
        onOpenChange={(open) => !open && setViewing(null)}
        title={viewing?.name ?? "User"}
        description={viewing?.email}
        footer={
          <button type="button" onClick={() => setViewing(null)} className="btn btn-filled btn-light text-xs">
            Close
          </button>
        }
      >
        {viewing && (
          <dl className="grid gap-4 s:grid-cols-2">
            <Detail label="Role">
              <RoleBadge role={viewing.role} />
              <span className="mt-1 block text-xs text-dark-grey">{ROLE_INFO[viewing.role].text}</span>
            </Detail>
            <Detail label="Email">{viewing.email}</Detail>
            <Detail label="Added">{formatDate(viewing.createdAt)}</Detail>
            <Detail label="Last sign-in">{viewing.lastLoginAt ? formatDate(viewing.lastLoginAt) : "Not yet"}</Detail>
          </dl>
        )}
      </AdminModal>

      <EditModal user={editing} onClose={() => setEditing(null)} onDone={() => router.refresh()} />
      <ResetModal user={resetting} onClose={() => setResetting(null)} />

      <ConfirmDelete
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Remove ${deleting?.name ?? "this person"}?`}
        text={`${deleting?.email ?? ""} will no longer be able to sign in to the dashboard. You can invite them again later.`}
        confirmLabel="Remove"
        busyLabel="Removing…"
        onConfirm={async () => {
          if (!deleting) return
          await adminRequest(`/api/admin/users/${deleting.id}`, { method: "DELETE" })
          router.refresh()
        }}
      />
    </>
  )
}

function Avatar({ user }: { user: DashboardUser }) {
  return (
    <span
      className={cn(
        "grid size-11 place-items-center rounded-full font-[family-name:var(--font-display)] text-xl",
        user.role === "ADMIN" ? "bg-ink text-rose-gold" : "bg-another-light-grey text-bordeaux",
      )}
    >
      {user.name.slice(0, 1).toUpperCase()}
    </span>
  )
}

function RoleBadge({ role }: { role: Role }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.6875rem] font-bold tracking-[0.06em] uppercase [&_svg]:size-3",
        role === "ADMIN" ? "bg-bordeaux text-blush" : "bg-another-light-grey text-plum-grey",
      )}
    >
      {role === "ADMIN" ? <Shield strokeWidth={2} /> : <UserRound strokeWidth={2} />}
      {ROLE_INFO[role].label}
    </span>
  )
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[0.6875rem] font-bold tracking-[0.08em] text-dark-grey uppercase">{label}</dt>
      <dd className="mt-1 text-sm break-words">{children}</dd>
    </div>
  )
}

function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-sm font-bold">{label}</span>
      {children}
      {error ? <span className="text-xs text-[#7d1a23]">{error}</span> : hint ? <span className="text-xs text-dark-grey">{hint}</span> : null}
    </label>
  )
}

/** Admin / Staff choice as two cards. */
function RolePicker({ value, onChange, disabled }: { value: Role; onChange: (role: Role) => void; disabled?: boolean }) {
  return (
    <div role="radiogroup" aria-label="Role" className="grid gap-2 s:grid-cols-2">
      {(Object.keys(ROLE_INFO) as Role[]).map((role) => (
        <button
          key={role}
          type="button"
          role="radio"
          aria-checked={value === role}
          disabled={disabled}
          onClick={() => onChange(role)}
          className={cn(
            "rounded-xl p-3 text-start ring-1 transition-colors disabled:cursor-not-allowed disabled:opacity-60",
            value === role ? "bg-ink/[0.04] ring-2 ring-bordeaux" : "ring-grey/50 hover:bg-another-light-grey",
          )}
        >
          <span className="flex items-center gap-2 text-sm font-bold">
            <span className={cn("grid size-4 place-items-center rounded-full ring-1", value === role ? "bg-bordeaux ring-bordeaux" : "ring-grey")}>
              {value === role && <span className="size-1.5 rounded-full bg-white" />}
            </span>
            {ROLE_INFO[role].label}
          </span>
          <span className="mt-1 block text-xs text-dark-grey">{ROLE_INFO[role].text}</span>
        </button>
      ))}
    </div>
  )
}

/** The generated password, shown once, with a copy button; and whether the email went out. */
function PasswordResult({ email, password, emailSent, kind }: { email: string; password: string; emailSent: boolean; kind: "invite" | "reset" }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }
  return (
    <div className="grid gap-4">
      <p className="text-sm text-dark-grey">
        {kind === "invite" ? "The account is ready." : "The new password is set; the old one no longer works."} This password is shown only now: copy it or take a
        screenshot.
      </p>
      <div className="rounded-xl bg-white p-4 ring-2 ring-bordeaux/25">
        <p className="text-[0.6875rem] font-bold tracking-[0.1em] text-dark-grey uppercase">Password for {email}</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <code className="min-w-0 flex-1 rounded-lg bg-[#f7f7f8] px-4 py-3 text-center font-mono text-[1.75rem] leading-none font-bold tracking-[0.12em] break-all text-light-black select-all">
            {password}
          </code>
          <button
            type="button"
            onClick={copy}
            className="flex h-12 shrink-0 items-center gap-2 rounded-full bg-bordeaux px-5 text-xs font-bold tracking-[0.06em] text-white uppercase transition-transform active:scale-95 [&_svg]:size-4"
          >
            {copied ? <Check strokeWidth={2.5} /> : <Copy strokeWidth={2} />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
      <p
        className={cn(
          "flex items-start gap-2 rounded-lg px-3 py-2 text-sm [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0",
          emailSent ? "bg-[#2f6b45]/10 text-[#24553a]" : "bg-[#a3242f]/10 text-[#7d1a23]",
        )}
      >
        {emailSent ? <MailCheck strokeWidth={1.75} /> : <MailWarning strokeWidth={1.75} />}
        {emailSent
          ? `${kind === "invite" ? "A welcome email" : "An email"} with the sign-in link and this password was sent to ${email}.`
          : `The email to ${email} could not be sent. Share the password with them yourself.`}
      </p>
    </div>
  )
}

function InviteModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<Role>("STAFF")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ password: string; emailSent: boolean; email: string } | null>(null)

  const close = () => {
    setName("")
    setEmail("")
    setRole("STAFF")
    setErrors({})
    setError("")
    setResult(null)
    onClose()
  }

  const submit = async (e?: FormEvent) => {
    e?.preventDefault()
    setBusy(true)
    setError("")
    setErrors({})
    const { data, message, errors: fieldErrors } = await send<{ password: string; emailSent: boolean; user: DashboardUser }>("/api/admin/users", "POST", {
      name,
      email,
      role,
    })
    setBusy(false)
    if (!data) {
      setError(message ?? "")
      setErrors(fieldErrors ?? {})
      return
    }
    setResult({ password: data.password, emailSent: data.emailSent, email: data.user.email })
    onDone()
  }

  return (
    <AdminModal
      open={open}
      onOpenChange={(next) => !next && !busy && close()}
      title={result ? "Invitation ready" : "Invite someone"}
      description={result ? undefined : "They get an email with the sign-in link and a password the system makes for them."}
      footer={
        result ? (
          <button type="button" onClick={close} className="btn btn-filled btn-dark text-xs">
            Done
          </button>
        ) : (
          <>
            <button type="button" onClick={close} className="btn btn-filled btn-light text-xs">
              Cancel
            </button>
            <button type="button" disabled={busy} onClick={() => submit()} className="btn btn-filled btn-dark gap-2 text-xs disabled:opacity-60 [&_svg]:size-4">
              <UserPlus strokeWidth={1.75} />
              {busy ? "Inviting…" : "Invite"}
            </button>
          </>
        )
      }
    >
      {result ? (
        <PasswordResult email={result.email} password={result.password} emailSent={result.emailSent} kind="invite" />
      ) : (
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <div className="grid gap-4 s:grid-cols-2">
            <Field label="Name" error={errors.name}>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoFocus className="field" placeholder="e.g. Aisha" />
            </Field>
            <Field label="Email" error={errors.email}>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} className="field" placeholder="name@example.com" />
            </Field>
          </div>
          <div className="grid gap-1.5">
            <span className="text-sm font-bold">Role</span>
            <RolePicker value={role} onChange={setRole} />
            {errors.role && <span className="text-xs text-[#7d1a23]">{errors.role}</span>}
          </div>
          <ErrorNote>{error}</ErrorNote>
          <button type="submit" hidden />
        </form>
      )}
    </AdminModal>
  )
}

function EditModal({ user, onClose, onDone }: { user: DashboardUser | null; onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState("")
  const [role, setRole] = useState<Role>("STAFF")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [openedFor, setOpenedFor] = useState<string | null>(null)
  if ((user?.id ?? null) !== openedFor) {
    setOpenedFor(user?.id ?? null)
    setName(user?.name ?? "")
    setRole(user?.role ?? "STAFF")
    setError("")
  }

  const save = async () => {
    if (!user) return
    setBusy(true)
    setError("")
    const { data, message, errors } = await send(`/api/admin/users/${user.id}`, "PATCH", { name, role })
    setBusy(false)
    if (!data) return setError(errors?.name || message || "Could not save.")
    onDone()
    onClose()
  }

  return (
    <AdminModal
      open={user !== null}
      onOpenChange={(open) => !open && !busy && onClose()}
      title={`Edit ${user?.name ?? ""}`}
      description={user?.email}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-filled btn-light text-xs">
            Cancel
          </button>
          <button type="button" disabled={busy} onClick={save} className="btn btn-filled btn-dark text-xs disabled:opacity-60">
            {busy ? "Saving…" : "Save changes"}
          </button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
        className="grid gap-4"
      >
        <Field label="Name">
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoFocus className="field" />
        </Field>
        <div className="grid gap-1.5">
          <span className="text-sm font-bold">Role</span>
          <RolePicker value={role} onChange={setRole} disabled={user?.isYou} />
          {user?.isYou && <span className="text-xs text-dark-grey">You can’t change your own role. Another admin can.</span>}
        </div>
        <ErrorNote>{error}</ErrorNote>
      </form>
    </AdminModal>
  )
}

function ResetModal({ user, onClose }: { user: DashboardUser | null; onClose: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [result, setResult] = useState<{ password: string; emailSent: boolean } | null>(null)

  const close = () => {
    setError("")
    setResult(null)
    onClose()
  }

  const reset = async () => {
    if (!user) return
    setBusy(true)
    setError("")
    const { data, message } = await send<{ password: string; emailSent: boolean }>(`/api/admin/users/${user.id}/password`, "POST")
    setBusy(false)
    if (!data) return setError(message ?? "Could not resend the password.")
    setResult(data)
  }

  return (
    <AdminModal
      open={user !== null}
      onOpenChange={(open) => !open && !busy && close()}
      size="sm"
      title={result ? "New password sent" : `Resend password to ${user?.name ?? ""}?`}
      footer={
        result ? (
          <button type="button" onClick={close} className="btn btn-filled btn-dark text-xs">
            Done
          </button>
        ) : (
          <>
            <button type="button" onClick={close} className="btn btn-filled btn-light text-xs">
              Cancel
            </button>
            <button type="button" disabled={busy} onClick={reset} className="btn btn-filled btn-dark gap-2 text-xs disabled:opacity-60 [&_svg]:size-4">
              <KeyRound strokeWidth={1.75} />
              {busy ? "Sending…" : "Resend password"}
            </button>
          </>
        )
      }
    >
      {result && user ? (
        <PasswordResult email={user.email} password={result.password} emailSent={result.emailSent} kind="reset" />
      ) : (
        <div className="grid gap-3 text-sm text-dark-grey">
          <p>
            A new password is made for <strong className="text-light-black">{user?.email}</strong> and emailed to them with the sign-in link. Their current password
            stops working and they are signed out.
          </p>
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}
    </AdminModal>
  )
}
