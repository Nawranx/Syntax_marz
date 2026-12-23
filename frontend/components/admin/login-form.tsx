"use client"

import { useState, type FormEvent, type ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Check, KeyRound, Lock, MailCheck, MapPin } from "lucide-react"
import { BRAND } from "@/brand/brand"
import { adminHref } from "@/lib/admin-path"
import { PasswordInput } from "./admin-ui"

type View = "signin" | "email" | "code"

/** POST JSON; field errors come back in `errors`. */
async function post(url: string, body: unknown) {
  try {
    const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    const data = await response.json().catch(() => ({}))
    return response.ok ? { ok: true as const } : { ok: false as const, message: (data.error as string) || "Something went wrong.", errors: (data.errors as Record<string, string>) ?? {} }
  } catch {
    return { ok: false as const, message: "Could not reach the server. Check your connection and try again.", errors: {} }
  }
}

/** The browser's location, if the person allows it (sign-in works the same without it). */
function getLocation(): Promise<{ latitude: number; longitude: number; accuracy: number } | null> {
  if (typeof navigator === "undefined" || !navigator.geolocation) return Promise.resolve(null)
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 6000)
    navigator.geolocation.getCurrentPosition(
      (p) => {
        clearTimeout(timer)
        resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: p.coords.accuracy })
      },
      () => {
        clearTimeout(timer)
        resolve(null)
      },
      { enableHighAccuracy: false, timeout: 5500, maximumAge: 60_000 },
    )
  })
}

/** Password warnings from the sign-in, shown once in the dashboard (see AdminShell). */
export const PASSWORD_WARNING_KEY = "marz-password-warning"

const CARD = "rounded-2xl bg-white p-7 shadow-[0_16px_40px_-16px_rgb(26_10_14/0.25)] ring-1 ring-ink/[0.06]"

function Alert({ tone = "error", children }: { tone?: "error" | "ok"; children: ReactNode }) {
  if (!children) return null
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`mb-4 flex items-start gap-2 rounded-lg px-3 py-2 text-sm [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0 ${tone === "error" ? "bg-[#a3242f]/10 text-[#7d1a23]" : "bg-[#2f6b45]/10 text-[#24553a]"}`}
    >
      {tone === "ok" && <Check strokeWidth={2} />}
      {children}
    </p>
  )
}

/**
 * Dashboard sign-in: email and password (a wrong pair never says which part is wrong), and "Forgot password?":
 * enter your email, get a 6-digit code by email, enter it with a new password twice, then sign in.
 */
export function LoginForm({ configured }: { configured: boolean }) {
  const router = useRouter()
  const [view, setView] = useState<View>("signin")
  const [email, setEmail] = useState("")
  const [error, setError] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState("")
  const [busy, setBusy] = useState(false)

  const go = (next: View) => {
    setView(next)
    setError("")
    setErrors({})
  }

  const signIn = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setBusy(true)
    setError("")
    setNotice("")
    const data = new FormData(e.currentTarget)
    const location = await getLocation()
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: String(data.get("email") ?? ""), password: String(data.get("password") ?? ""), location }),
    }).catch(() => null)
    const body = (await response?.json().catch(() => ({}))) ?? {}
    setBusy(false)
    if (!response) return setError("Could not reach the server. Check your connection and try again.")
    if (!response.ok) return setError(body.error || "Please enter the correct email and password.")
    try {
      if (body.warnings?.weak || body.warnings?.leaked) sessionStorage.setItem(PASSWORD_WARNING_KEY, JSON.stringify(body.warnings))
      else sessionStorage.removeItem(PASSWORD_WARNING_KEY)
    } catch {}
    router.replace(adminHref())
    router.refresh()
  }

  const sendCode = async (e?: FormEvent) => {
    e?.preventDefault()
    setBusy(true)
    setError("")
    const result = await post("/api/admin/password/forgot", { email })
    setBusy(false)
    if (!result.ok) return setError(result.message)
    setNotice("")
    go("code")
  }

  const reset = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const body = {
      email,
      code: String(data.get("code") ?? ""),
      newPassword: String(data.get("newPassword") ?? ""),
      confirmPassword: String(data.get("confirmPassword") ?? ""),
    }
    const local: Record<string, string> = {}
    if (body.code.replace(/\D/g, "").length !== 6) local.code = "Enter the 6-digit code from the email."
    if (body.newPassword.length < 8) local.newPassword = "Use at least 8 characters."
    else if (body.confirmPassword !== body.newPassword) local.confirmPassword = "The passwords don't match."
    setErrors(local)
    setError("")
    if (Object.keys(local).length) return
    setBusy(true)
    const result = await post("/api/admin/password/reset", body)
    setBusy(false)
    if (!result.ok) {
      setErrors(result.errors)
      return setError(Object.keys(result.errors).length ? "" : result.message)
    }
    go("signin")
    setNotice("Your password was changed. Sign in with your email and new password.")
  }

  const fieldError = (key: string) => (errors[key] ? <span className="text-xs text-[#7d1a23]">{errors[key]}</span> : null)

  return (
    <main className="grid min-h-screen place-items-center bg-[#eeeef0] px-4 py-10">
      <div className="w-full max-w-sm">
        <Link href="/" aria-label="Marz - back to the website" className="mx-auto mb-10 block w-fit transition-opacity hover:opacity-80">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={BRAND.logos.onLight.src} alt="Marz" className="h-20 w-auto" />
        </Link>

        {view === "email" && (
          <form onSubmit={sendCode} className={CARD}>
            <span className="mb-4 grid size-11 place-items-center rounded-full bg-another-light-grey text-bordeaux [&_svg]:size-5">
              <KeyRound strokeWidth={1.5} />
            </span>
            <h1 className="mb-1 font-[family-name:var(--font-display)] text-3xl font-medium text-light-black">Forgot password?</h1>
            <p className="mb-6 text-sm text-dark-grey">Enter the email you sign in with. We&apos;ll email you a 6-digit code to set a new password.</p>
            <label className="mb-4 grid gap-2">
              <span className="text-sm font-bold">Email</span>
              <input type="email" required autoFocus autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="field" placeholder="you@example.com" />
            </label>
            <Alert>{error}</Alert>
            <button type="submit" disabled={busy} className="btn btn-filled btn-dark w-full text-sm disabled:opacity-60">
              {busy ? "Sending code…" : "Send code"}
            </button>
            <button type="button" onClick={() => go("signin")} className="mx-auto mt-4 flex items-center gap-1.5 text-xs font-bold text-accent hover:underline [&_svg]:size-3.5">
              <ArrowLeft strokeWidth={2} />
              Back to sign in
            </button>
          </form>
        )}

        {view === "code" && (
          <form onSubmit={reset} className={CARD} noValidate>
            <span className="mb-4 grid size-11 place-items-center rounded-full bg-another-light-grey text-bordeaux [&_svg]:size-5">
              <MailCheck strokeWidth={1.5} />
            </span>
            <h1 className="mb-1 font-[family-name:var(--font-display)] text-3xl font-medium text-light-black">Check your email</h1>
            <p className="mb-6 text-sm text-dark-grey">
              We sent a 6-digit code to <strong className="text-light-black">{email}</strong>. It works for 15 minutes.
            </p>
            <label className="mb-4 grid gap-2">
              <span className="text-sm font-bold">Code</span>
              <input
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                maxLength={6}
                className="field text-center font-mono text-2xl tracking-[0.5em]"
                placeholder="••••••"
              />
              {fieldError("code")}
            </label>
            <label className="mb-4 grid gap-2">
              <span className="text-sm font-bold">New password</span>
              <PasswordInput name="newPassword" autoComplete="new-password" minLength={8} />
              {errors.newPassword ? fieldError("newPassword") : <span className="text-xs text-dark-grey">At least 8 characters.</span>}
            </label>
            <label className="mb-5 grid gap-2">
              <span className="text-sm font-bold">Confirm new password</span>
              <PasswordInput name="confirmPassword" autoComplete="new-password" />
              {fieldError("confirmPassword")}
            </label>
            <Alert>{error}</Alert>
            <button type="submit" disabled={busy} className="btn btn-filled btn-dark w-full text-sm disabled:opacity-60">
              {busy ? "Saving…" : "Save new password"}
            </button>
            <div className="mt-4 flex items-center justify-between text-xs">
              <button type="button" onClick={() => go("email")} className="flex items-center gap-1.5 font-bold text-accent hover:underline [&_svg]:size-3.5">
                <ArrowLeft strokeWidth={2} />
                Change email
              </button>
              <button type="button" disabled={busy} onClick={() => sendCode()} className="font-bold text-accent hover:underline disabled:opacity-50">
                Send a new code
              </button>
            </div>
          </form>
        )}

        {view === "signin" && (
          <form className={CARD} onSubmit={signIn}>
            <h1 className="mb-1 font-[family-name:var(--font-display)] text-3xl font-medium text-light-black">Admin</h1>
            <p className="mb-6 text-sm text-dark-grey">Sign in to manage orders, products, media and messages.</p>
            {configured ? (
              <>
                <Alert tone="ok">{notice}</Alert>
                <label className="mb-4 grid gap-2">
                  <span className="text-sm font-bold">Email</span>
                  <input name="email" type="email" required autoFocus autoComplete="username" defaultValue={email} className="field" placeholder="you@example.com" />
                </label>
                <label className="mb-2 grid gap-2">
                  <span className="text-sm font-bold">Password</span>
                  <PasswordInput name="password" required autoComplete="current-password" />
                </label>
                <div className="mb-5 flex justify-end">
                  <button type="button" onClick={() => go("email")} className="tap-area text-xs font-bold text-accent hover:underline">
                    Forgot password?
                  </button>
                </div>
                <Alert>{error}</Alert>
                <button type="submit" disabled={busy} className="btn btn-filled btn-dark w-full gap-2 text-sm disabled:opacity-60 [&_svg]:size-4">
                  <Lock strokeWidth={1.5} />
                  {busy ? "Signing in…" : "Sign in"}
                </button>
                <p className="mt-4 flex gap-2 text-xs leading-relaxed text-dark-grey [&_svg]:mt-0.5 [&_svg]:size-3.5 [&_svg]:shrink-0">
                  <MapPin strokeWidth={1.75} />
                  For your security each sign-in is recorded with its time, IP address and device, and emailed to you. Your browser may ask to share
                  your location: allowing it adds your location to that email, and signing in works either way.
                </p>
              </>
            ) : (
              <p className="rounded-lg bg-surface px-4 py-3 text-sm text-dark-grey">
                The admin is not set up yet. Set <code className="font-bold text-light-black">ADMIN_EMAIL</code> and{" "}
                <code className="font-bold text-light-black">ADMIN_PASSWORD</code> in <code className="font-bold text-light-black">backend/.env.local</code>, then
                run <code className="font-bold text-light-black">bun run db:seed</code> in the backend folder.
              </p>
            )}
          </form>
        )}

        <Link
          href="/"
          className="mx-auto mt-6 flex w-fit items-center gap-2 rounded-full px-4 py-2 text-sm text-plum-grey transition-colors hover:bg-white hover:text-bordeaux [&_svg]:size-4"
        >
          <ArrowLeft strokeWidth={1.5} />
          Back to website
        </Link>
      </div>
    </main>
  )
}
