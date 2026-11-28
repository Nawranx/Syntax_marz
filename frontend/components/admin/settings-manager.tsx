"use client"

import { useEffect, useState, type FormEvent, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { Check, KeyRound, Mail, ShieldCheck, User } from "lucide-react"
import { formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"
import { PasswordInput } from "./admin-ui"

type Profile = { name: string; email: string; passwordSource: "env" | "database"; passwordUpdatedAt: string | null }
type Errors = Record<string, string>

/** Send a settings form; field errors come back in `errors`. */
async function send(method: "PATCH" | "POST", body: Record<string, string>) {
  const response = await fetch("/api/admin/settings", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
  const data = await response.json().catch(() => ({}))
  return response.ok ? null : { message: (data.error as string) || "Something went wrong.", errors: (data.errors as Errors) ?? {} }
}

const MIN_PASSWORD = 8

/** Settings: the admin's name, email and password (shown hidden), editing the profile and changing the password. */
export type SignIn = { id: string; at: string; ip: string; device: string; browser: string; place: string; latitude: number | null; longitude: number | null }

export function SettingsManager({ profile, signIns }: { profile: Profile; signIns: SignIn[] }) {
  return (
    <div className="grid max-w-5xl gap-6 l:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="grid h-fit gap-6">
        <AccountCard profile={profile} />
        <RecentSignIns signIns={signIns} />
      </div>
      <div className="grid gap-6">
        <ProfileForm profile={profile} />
        <PasswordForm />
      </div>
    </div>
  )
}

function AccountCard({ profile }: { profile: Profile }) {
  return (
    <section className="h-fit rounded-2xl bg-white p-6 ring-1 ring-grey/40">
      <span className="mb-4 grid size-16 place-items-center rounded-full bg-rose-gold font-[family-name:var(--font-display)] text-3xl text-ink">
        {profile.name.slice(0, 1).toUpperCase()}
      </span>
      <h2 className="font-[family-name:var(--font-display)] text-[1.65rem] font-medium">My information</h2>
      <dl className="mt-4 grid gap-4 text-sm">
        <Row icon={<User />} label="Name">
          {profile.name}
        </Row>
        <Row icon={<Mail />} label="Email">
          <span className="break-all">{profile.email}</span>
        </Row>
        <Row icon={<KeyRound />} label="Password">
          <span className="tracking-[0.3em]">••••••••</span>
          <span className="mt-1 block text-xs tracking-normal text-dark-grey">
            {profile.passwordSource === "database" && profile.passwordUpdatedAt
              ? `Account last updated ${formatDate(profile.passwordUpdatedAt)}`
              : "From the .env file"}
            . Stored only as a secure hash, so it can’t be shown here.
          </span>
        </Row>
      </dl>
    </section>
  )
}

function Row({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-another-light-grey text-bordeaux [&_svg]:size-4 [&_svg]:stroke-[1.5]">{icon}</span>
      <div className="min-w-0">
        <dt className="text-[0.6875rem] font-bold tracking-[0.1em] text-dark-grey uppercase">{label}</dt>
        <dd className="mt-0.5 text-base">{children}</dd>
      </div>
    </div>
  )
}

function Card({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-6 ring-1 ring-grey/40">
      <h2 className="font-[family-name:var(--font-display)] text-[1.65rem] font-medium">{title}</h2>
      <p className="mb-5 text-sm text-dark-grey">{description}</p>
      {children}
    </section>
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

function Status({ error, success }: { error: string; success: string }) {
  if (error) return <p role="alert" className="rounded-lg bg-[#a3242f]/10 px-3 py-2 text-sm text-[#7d1a23]">{error}</p>
  if (success)
    return (
      <p role="status" className="flex items-center gap-2 rounded-lg bg-[#2f6b45]/10 px-3 py-2 text-sm text-[#24553a] [&_svg]:size-4">
        <Check strokeWidth={2} />
        {success}
      </p>
    )
  return null
}

function useFlash() {
  const [success, setSuccess] = useState("")
  useEffect(() => {
    if (!success) return
    const timer = setTimeout(() => setSuccess(""), 5000)
    return () => clearTimeout(timer)
  }, [success])
  return [success, setSuccess] as const
}

function ProfileForm({ profile }: { profile: Profile }) {
  const router = useRouter()
  const [name, setName] = useState(profile.name)
  const [email, setEmail] = useState(profile.email)
  const [currentPassword, setCurrentPassword] = useState("")
  const [errors, setErrors] = useState<Errors>({})
  const [error, setError] = useState("")
  const [success, setSuccess] = useFlash()
  const [busy, setBusy] = useState(false)
  const emailChanged = email.trim().toLowerCase() !== profile.email
  const changed = name.trim() !== profile.name || emailChanged

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError("")
    setErrors({})
    const failed = await send("PATCH", { name, email, currentPassword })
    setBusy(false)
    if (failed) {
      setError(failed.message)
      setErrors(failed.errors)
      return
    }
    setCurrentPassword("")
    setSuccess("Your information was saved.")
    router.refresh()
  }

  return (
    <Card title="Edit my information" description="Your name shows in the admin; your email is what you sign in with.">
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <div className="grid gap-4 s:grid-cols-2">
          <Field label="Name" error={errors.name}>
            <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} autoComplete="name" className="field" />
          </Field>
          <Field label="Email" error={errors.email}>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={120} autoComplete="username" className="field" />
          </Field>
        </div>
        {emailChanged && (
          <Field label="Current password" error={errors.currentPassword} hint="Needed to change the email you sign in with.">
            <PasswordInput value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" />
          </Field>
        )}
        <Status error={error} success={success} />
        <div>
          <button type="submit" disabled={busy || !changed} className="btn btn-filled btn-dark text-xs disabled:opacity-50">
            {busy ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </Card>
  )
}

/** Rough strength: length plus a mix of letters, numbers and symbols. */
function strength(password: string) {
  if (!password) return 0
  let score = password.length >= MIN_PASSWORD ? 1 : 0
  if (password.length >= 12) score++
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++
  return score
}

const STRENGTH = ["Too short", "Weak", "Fair", "Good", "Strong"]

function PasswordForm() {
  const router = useRouter()
  const [values, setValues] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" })
  const [errors, setErrors] = useState<Errors>({})
  const [error, setError] = useState("")
  const [success, setSuccess] = useFlash()
  const [busy, setBusy] = useState(false)
  const score = strength(values.newPassword)
  const set = (key: keyof typeof values) => (e: { target: { value: string } }) => setValues((v) => ({ ...v, [key]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const local: Errors = {}
    if (!values.currentPassword) local.currentPassword = "Enter your current password."
    if (values.newPassword.length < MIN_PASSWORD) local.newPassword = `Use at least ${MIN_PASSWORD} characters.`
    else if (values.confirmPassword !== values.newPassword) local.confirmPassword = "The passwords don't match."
    setErrors(local)
    setError("")
    if (Object.keys(local).length) return
    setBusy(true)
    const failed = await send("POST", values)
    setBusy(false)
    if (failed) {
      setError(failed.message)
      setErrors(failed.errors)
      return
    }
    setValues({ currentPassword: "", newPassword: "", confirmPassword: "" })
    setSuccess("Your password was changed: other devices are signed out, and we emailed you a confirmation.")
    router.refresh()
  }

  return (
    <Card title="Change password" description="Enter your current password, then choose a new one and type it again to confirm.">
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <Field label="Current password" error={errors.currentPassword}>
          <PasswordInput value={values.currentPassword} onChange={set("currentPassword")} autoComplete="current-password" required />
        </Field>
        <div className="grid gap-4 s:grid-cols-2">
          <Field label="New password" error={errors.newPassword}>
            <PasswordInput value={values.newPassword} onChange={set("newPassword")} autoComplete="new-password" required minLength={MIN_PASSWORD} />
          </Field>
          <Field label="Confirm new password" error={errors.confirmPassword}>
            <PasswordInput value={values.confirmPassword} onChange={set("confirmPassword")} autoComplete="new-password" required />
          </Field>
        </div>
        {values.newPassword && (
          <div className="grid gap-1.5" aria-live="polite">
            <div className="grid grid-cols-4 gap-1.5">
              {[1, 2, 3, 4].map((n) => (
                <span
                  key={n}
                  className={cn(
                    "h-1.5 rounded-full transition-colors",
                    n <= score ? (score <= 1 ? "bg-[#a3242f]" : score === 2 ? "bg-rose-gold" : "bg-[#2f6b45]") : "bg-grey/40",
                  )}
                />
              ))}
            </div>
            <span className="text-xs text-dark-grey">
              {STRENGTH[score]} · use {MIN_PASSWORD}+ characters; mixing upper and lower case, numbers and symbols makes it stronger.
            </span>
          </div>
        )}
        <Status error={error} success={success} />
        <div className="flex items-center gap-3">
          <button type="submit" disabled={busy} className="btn btn-filled btn-dark gap-2 text-xs disabled:opacity-60 [&_svg]:size-4">
            <ShieldCheck strokeWidth={1.5} />
            {busy ? "Changing…" : "Change password"}
          </button>
        </div>
      </form>
    </Card>
  )
}

/** Your last sign-ins: when, IP address, device, browser and location (each one was also emailed to you). */
function RecentSignIns({ signIns }: { signIns: SignIn[] }) {
  return (
    <section className="rounded-2xl bg-white p-6 ring-1 ring-grey/40">
      <h2 className="font-[family-name:var(--font-display)] text-[1.65rem] font-medium">Recent sign-ins</h2>
      <p className="mb-4 text-sm text-dark-grey">Each sign-in is also emailed to you. Don&apos;t recognise one? Change your password.</p>
      {signIns.length === 0 ? (
        <p className="text-sm text-dark-grey">No sign-ins recorded yet.</p>
      ) : (
        <ul className="divide-y divide-grey/30">
          {signIns.map((s, i) => (
            <li key={s.id} className="py-3 text-sm first:pt-0 last:pb-0">
              <p className="flex flex-wrap items-center justify-between gap-2 font-bold">
                {formatDate(s.at)}
                {i === 0 && <span className="rounded-full bg-[#2f9e5b]/12 px-2 py-0.5 text-[0.625rem] tracking-[0.06em] text-[#24553a] uppercase">Latest</span>}
              </p>
              <p className="text-dark-grey">
                {s.device} · {s.browser} · IP {s.ip}
              </p>
              <p className="text-xs text-dark-grey">
                {s.latitude !== null && s.longitude !== null ? (
                  <a href={`https://www.google.com/maps?q=${s.latitude},${s.longitude}`} target="_blank" rel="noopener noreferrer" className="font-bold text-accent hover:underline">
                    View location on the map
                  </a>
                ) : (
                  s.place || "Location not shared"
                )}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
