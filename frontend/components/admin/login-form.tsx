"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, KeyRound, Lock } from "lucide-react"
import { BRAND } from "@/brand/brand"
import { adminHref } from "@/lib/admin-path"
import { PasswordInput } from "./admin-ui"

/** Admin sign-in on Oxblood Ink: email and password, a "Forgot password?" help panel and a way back to the shop. */
export function LoginForm({ configured }: { configured: boolean }) {
  const router = useRouter()
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [forgot, setForgot] = useState(false)

  return (
    <main className="grid min-h-screen place-items-center bg-ink px-4 py-10">
      <div className="w-full max-w-sm">
        <Link href="/" aria-label="Marz - back to the website" className="mx-auto mb-10 block w-fit transition-[filter] hover:brightness-125">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={BRAND.logos.onDark.src} alt="Marz" className="h-20 w-auto" />
        </Link>

        {forgot ? (
          <div className="rounded-2xl bg-white p-7 shadow-2xl">
            <span className="mb-4 grid size-11 place-items-center rounded-full bg-surface text-bordeaux [&_svg]:size-5">
              <KeyRound strokeWidth={1.5} />
            </span>
            <h1 className="mb-2 font-[family-name:var(--font-display)] text-3xl font-medium text-light-black">Forgot password?</h1>
            <p className="mb-4 text-sm text-dark-grey">
              For security, the admin email and password are kept on the server and are never sent by email. To reset them:
            </p>
            <ol className="mb-6 list-decimal space-y-1.5 ps-5 text-sm text-dark-grey">
              <li>
                Open <code className="font-bold text-light-black">frontend/.env</code> and set{" "}
                <code className="font-bold text-light-black">ADMIN_EMAIL</code> and <code className="font-bold text-light-black">ADMIN_PASSWORD</code>.
              </li>
              <li>
                In the <code className="font-bold text-light-black">frontend</code> folder, run{" "}
                <code className="font-bold text-light-black">bun run admin:reset</code>.
              </li>
              <li>Sign in with those details, then choose a new password in Settings.</li>
            </ol>
            <button type="button" onClick={() => setForgot(false)} className="btn btn-filled btn-dark w-full gap-2 text-sm [&_svg]:size-4">
              <ArrowLeft strokeWidth={1.5} />
              Back to sign in
            </button>
          </div>
        ) : (
          <form
            className="rounded-2xl bg-white p-7 shadow-2xl"
            onSubmit={async (e) => {
              e.preventDefault()
              setBusy(true)
              setError("")
              const data = new FormData(e.currentTarget)
              try {
                const response = await fetch("/api/admin/login", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ email: String(data.get("email") ?? ""), password: String(data.get("password") ?? "") }),
                })
                if (!response.ok) {
                  setError((await response.json().catch(() => ({}))).error || "Could not sign in.")
                  return
                }
                router.replace(adminHref())
                router.refresh()
              } catch {
                setError("Could not reach the server. Check your connection and try again.")
              } finally {
                setBusy(false)
              }
            }}
          >
            <h1 className="mb-1 font-[family-name:var(--font-display)] text-3xl font-medium text-light-black">Admin</h1>
            <p className="mb-6 text-sm text-dark-grey">Sign in to manage orders, products, media and messages.</p>
            {configured ? (
              <>
                <label className="mb-4 grid gap-2">
                  <span className="text-sm font-bold">Email</span>
                  <input name="email" type="email" required autoFocus autoComplete="username" className="field" placeholder="you@example.com" />
                </label>
                <label className="mb-2 grid gap-2">
                  <span className="text-sm font-bold">Password</span>
                  <PasswordInput name="password" required autoComplete="current-password" />
                </label>
                <div className="mb-5 flex justify-end">
                  <button type="button" onClick={() => setForgot(true)} className="text-xs font-bold text-accent hover:underline">
                    Forgot password?
                  </button>
                </div>
                {error && (
                  <p role="alert" className="mb-4 rounded-lg bg-[#a3242f]/10 px-3 py-2 text-sm text-[#7d1a23]">
                    {error}
                  </p>
                )}
                <button type="submit" disabled={busy} className="btn btn-filled btn-dark w-full gap-2 text-sm disabled:opacity-60 [&_svg]:size-4">
                  <Lock strokeWidth={1.5} />
                  {busy ? "Signing in…" : "Sign in"}
                </button>
              </>
            ) : (
              <p className="rounded-lg bg-surface px-4 py-3 text-sm text-dark-grey">
                The admin is locked. Set <code className="font-bold text-light-black">ADMIN_EMAIL</code> and{" "}
                <code className="font-bold text-light-black">ADMIN_PASSWORD</code> in the frontend{" "}
                <code className="font-bold text-light-black">.env</code> file, then restart the server.
              </p>
            )}
          </form>
        )}

        <Link
          href="/"
          className="mx-auto mt-6 flex w-fit items-center gap-2 rounded-full px-4 py-2 text-sm text-blush/80 transition-colors hover:bg-blush/10 hover:text-blush [&_svg]:size-4"
        >
          <ArrowLeft strokeWidth={1.5} />
          Back to website
        </Link>
      </div>
    </main>
  )
}
