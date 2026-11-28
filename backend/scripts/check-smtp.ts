// Checks the Gmail SMTP settings the app uses (without sending an email or printing the password).
import nodemailer from "nodemailer"
import { smtpSettings } from "../lib/env"

const s = smtpSettings()
const to = s.to || s.user
const checks: [string, boolean, string][] = [
  ["Gmail address set", Boolean(s.user), s.user ? s.user.replace(/^(.).*(@.*)$/, "$1***$2") : "missing: SMTP_USER (or email in backend/.env)"],
  ["App password set", Boolean(s.pass), s.pass ? "present (hidden)" : "missing: SMTP_PASS (or app_password in backend/.env)"],
  ["App password looks like a Google App Password", /^[a-z]{16}$/i.test(s.pass), "16 letters once spaces are removed"],
  ["Server", s.host === "smtp.gmail.com", s.host],
  ["Port", s.port === 465 || s.port === 587, `${s.port} (${s.port === 465 ? "SSL" : "STARTTLS"})`],
  ["Order emails go to", Boolean(to), to ? to.replace(/^(.).*(@.*)$/, "$1***$2") + (s.to ? "" : " (the Gmail address itself; set ORDER_NOTIFY_EMAIL to change)") : "nobody"],
]
for (const [label, ok, note] of checks) console.log(`${ok ? "OK  " : "WARN"} ${label}: ${note}`)

const transport = nodemailer.createTransport({ host: s.host, port: s.port, secure: s.port === 465, auth: { user: s.user, pass: s.pass } })
try {
  await transport.verify()
  console.log("OK   Gmail sign-in: accepted (the app can send order emails)")
} catch (e) {
  const err = e as { code?: string; responseCode?: number; message?: string }
  console.log("FAIL Gmail sign-in:", err.code, err.responseCode, String(err.message).split("\n")[0].slice(0, 140))
}
