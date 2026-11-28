import nodemailer from "nodemailer"
import { db } from "@/lib/db"
import { renderEmail, type Email } from "@/lib/email-template"
import { adminLoginUrl, adminUrl, smtpSettings } from "@/lib/env"
import { formatPrice } from "@/lib/money"
import type { OrderSummary } from "@/lib/order-message"

/**
 * Emails through Gmail SMTP, configured only on the server (never sent to the browser): the Gmail address and
 * Google App Password come from .env / .env.local (SMTP_USER / SMTP_PASS, optional ORDER_NOTIFY_EMAIL,
 * SMTP_HOST, SMTP_PORT) or the lower-case names in .env (see lib/env.ts). Every email uses the one design in
 * lib/email-template.ts. Sending never throws: a mail problem must not lose an order or a message.
 */
function config() {
  const settings = smtpSettings()
  if (!settings.user || !settings.pass) return null
  return { ...settings, to: settings.to || settings.user }
}

export function mailConfigured() {
  return config() !== null
}

/** Send one email; returns whether it went out. */
async function send(to: string | string[], subject: string, email: Email, replyTo?: string) {
  const settings = config()
  const recipients = [...new Set([to].flat().map((t) => t.trim().toLowerCase()).filter(Boolean))]
  if (!settings || !recipients.length) {
    if (!settings) console.warn(`[mail] "${subject}" not sent: set SMTP_USER and SMTP_PASS.`)
    return false
  }
  const { html, text } = renderEmail(email)
  try {
    const transport = nodemailer.createTransport({ host: settings.host, port: settings.port, secure: settings.port === 465, auth: { user: settings.user, pass: settings.pass } })
    await transport.sendMail({ from: `"Marz" <${settings.user}>`, to: recipients.join(", "), replyTo, subject, html, text })
    return true
  } catch (error) {
    console.error(`[mail] "${subject}" failed:`, error)
    return false
  }
}

/** Everyone who should hear about new orders and messages: the shop inbox plus every admin and staff member. */
async function teamInboxes() {
  const settings = config()
  const people = await db.admin.findMany({ select: { email: true } })
  return [settings?.to ?? "", ...people.map((p) => p.email)]
}

const when = (iso: string) => new Date(iso).toLocaleString("en-LK", { dateStyle: "full", timeStyle: "short", timeZone: process.env.SHOP_TIMEZONE?.trim() || "Asia/Colombo" })

const itemsBlock = (order: OrderSummary) => ({
  type: "items" as const,
  items: order.items.map((i) => ({ name: i.name, detail: i.colourName, quantity: i.quantity, price: formatPrice(i.unitPrice), subtotal: formatPrice(i.subtotal) })),
  total: formatPrice(order.total),
})

/**
 * A new order: the team gets a notification with a "View order" button to the dashboard, and the customer a
 * confirmation. Returns whether the team notification went out.
 */
export async function sendOrderEmails(order: OrderSummary): Promise<boolean> {
  const c = order.customer
  const teamSent = await send(
    await teamInboxes(),
    `New order ${order.id} · ${c.name} · ${formatPrice(order.total)}`,
    {
      preheader: `${c.name} ordered ${order.items.reduce((n, i) => n + i.quantity, 0)} watch(es), ${formatPrice(order.total)}.`,
      heading: `New order ${order.id}`,
      intro: `${c.name} placed an order on ${when(order.createdAt)}. It is waiting in the dashboard under New orders.`,
      blocks: [
        { type: "rows", title: "Customer", rows: [["Name", c.name], ["WhatsApp / contact", c.phone], ["Email", c.email], ["Delivery address", c.address], ...(c.notes ? [["Notes", c.notes] as [string, string]] : [])] },
        itemsBlock(order),
      ],
      button: { label: "View order", url: adminUrl("orders?status=new") },
      footnote: "You receive this because you are an admin or staff member of the Marz dashboard.",
    },
    c.email,
  )
  await send(c.email, `Thank you for your order ${order.id}`, {
    preheader: `We received your order ${order.id}. Send it to us on WhatsApp to complete it.`,
    heading: `Thank you, ${c.name}!`,
    intro: `We received your order ${order.id}. To complete it, please send your order details to us on WhatsApp (the button on the thank-you screen), and we will confirm payment and delivery with you there.`,
    blocks: [itemsBlock(order), { type: "rows", title: "Delivery", rows: [["Address", c.address], ["Contact", c.phone]] }],
    footnote: "Questions? Just reply to this email or message us on WhatsApp.",
  })
  return teamSent
}

/** A message from the Get in touch page: a thank-you to the sender, and a notification to the team. */
export async function sendMessageEmails(message: { name: string; email: string; message: string; createdAt: string }) {
  await send(message.email, "Thank you for contacting Marz", {
    preheader: "We received your message and will reply soon.",
    heading: `Thank you, ${message.name}!`,
    intro: "We received your message and will reply by email as soon as we can. Here is a copy of what you sent:",
    blocks: [{ type: "quote", text: message.message }],
    footnote: "For a quicker answer you can also message us on WhatsApp.",
  })
  await send(
    await teamInboxes(),
    `New message from ${message.name}`,
    {
      preheader: message.message.slice(0, 120),
      heading: "New message",
      intro: `${message.name} wrote on ${when(message.createdAt)} from the Get in touch page.`,
      blocks: [
        { type: "rows", rows: [["Name", message.name], ["Email", message.email]] },
        { type: "quote", text: message.message },
      ],
      button: { label: "View message", url: adminUrl("messages") },
      footnote: "Reply to this email to answer them directly. You receive this because you are an admin or staff member of the Marz dashboard.",
    },
    message.email,
  )
}

type AccountEmail = {
  to: string
  name: string
  role: "ADMIN" | "STAFF"
  password: string
  /** "invite": welcome email for a new person; "reset": a new password set by an admin. */
  kind: "invite" | "reset"
  invitedBy: string
}

/** Welcome (or new password) email with the sign-in link and the password the system generated. */
export function sendAccountEmail(mail: AccountEmail) {
  const role = mail.role === "ADMIN" ? "Admin (full access)" : "Staff"
  const invite = mail.kind === "invite"
  return send(mail.to, invite ? "Welcome to the Marz dashboard" : "Your new Marz dashboard password", {
    preheader: invite ? `${mail.invitedBy} invited you to the Marz dashboard.` : "Your Marz dashboard password was changed.",
    heading: invite ? `Welcome, ${mail.name}` : `Your new password, ${mail.name}`,
    intro: invite
      ? `${mail.invitedBy} invited you to the Marz shop dashboard as ${role}. Sign in with the email and password below.`
      : `${mail.invitedBy} set a new password for your Marz dashboard account. Your previous password no longer works.`,
    blocks: [
      { type: "rows", rows: [["Email", mail.to], ["Role", role]] },
      { type: "code", label: "Your password", value: mail.password, note: "Type it exactly as shown (capital and small letters matter)." },
    ],
    button: { label: "Sign in to the dashboard", url: adminLoginUrl() },
    footnote: "You can keep this password, or change it any time in the dashboard under Settings. Never share it with anyone.",
  })
}

/** Forgot password: the 6-digit code to set a new password. */
export function sendResetCode(to: string, name: string, code: string, minutes: number) {
  return send(to, `${code} is your Marz password reset code`, {
    preheader: `Your code is ${code}. It expires in ${minutes} minutes.`,
    heading: "Reset your password",
    intro: `Hello ${name}, use this code on the sign-in page to choose a new password for the Marz dashboard.`,
    blocks: [{ type: "code", label: "Your code", value: code, note: `It expires in ${minutes} minutes and works once.` }],
    footnote: "Didn't ask for this? You can ignore this email: your password stays the same.",
  })
}

/** After a password reset: a heads-up that it changed. */
export function sendPasswordChanged(to: string, name: string) {
  return send(to, "Your Marz dashboard password was changed", {
    preheader: "Your password was just changed.",
    heading: "Password changed",
    intro: `Hello ${name}, the password for your Marz dashboard account was just changed. You can now sign in with your new password.`,
    button: { label: "Sign in", url: adminLoginUrl() },
    footnote: "If you didn't change it, ask an admin to resend your password straight away.",
  })
}

/** Recycle bin: the code that confirms restoring or deleting items for good. */
export function sendActionCode(to: string, name: string, action: "restore" | "delete", count: number, code: string, minutes: number) {
  const what = `${count} ${count === 1 ? "item" : "items"}`
  const verb = action === "restore" ? "restore" : "delete for good"
  return send(to, `${code} is your code to ${verb} ${what}`, {
    preheader: `Your code is ${code}. It expires in ${minutes} minutes.`,
    heading: action === "restore" ? "Confirm restoring" : "Confirm deleting for good",
    intro: `Hello ${name}, you asked to ${verb} ${what} in the Marz recycle bin. Enter this code in the dashboard to continue.`,
    blocks: [{ type: "code", label: "Your code", value: code, note: `It expires in ${minutes} minutes and works once, only for this selection.` }],
    footnote: action === "delete" ? "Deleting for good can't be undone. Didn't ask for this? Ignore this email: nothing changes." : "Didn't ask for this? Ignore this email: nothing changes.",
  })
}

/** "Someone signed in to your account": time, IP address, device, browser and location. */
export function sendLoginAlert(
  to: string,
  name: string,
  event: { createdAt: Date; ip: string; device: string; browser: string; place: string; latitude: number | null; longitude: number | null; accuracy: number | null },
) {
  const map = event.latitude !== null && event.longitude !== null ? `https://www.google.com/maps?q=${event.latitude},${event.longitude}` : ""
  const location = map
    ? `${event.latitude!.toFixed(5)}, ${event.longitude!.toFixed(5)}${event.accuracy ? ` (within about ${Math.round(event.accuracy)} m)` : ""}`
    : "Not shared (location was not allowed in the browser)"
  return send(to, "New sign-in to your Marz dashboard account", {
    preheader: `Signed in on ${event.device}, ${event.browser}, at ${when(event.createdAt.toISOString())}.`,
    heading: "New sign-in to your account",
    intro: `Hello ${name}, your Marz dashboard account was just signed in to. If this was you, there's nothing to do.`,
    blocks: [
      {
        type: "rows",
        rows: [
          ["Time", when(event.createdAt.toISOString())],
          ["IP address", event.ip],
          ["Device", event.device],
          ["Browser", event.browser],
          ["Area (from the network)", event.place || "Not available"],
          ["Exact location", location],
        ],
      },
    ],
    ...(map ? { button: { label: "View location on the map", url: map } } : {}),
    footnote:
      "Wasn't you? Change your password straight away: on the sign-in page choose “Forgot password?”, or ask an admin to resend your password. That signs out every other device.",
  })
}

/** Weekly at most: your password is weak and/or was found in a known data leak. */
export function sendPasswordWarning(to: string, name: string, health: { weak: boolean; leaked: boolean }) {
  const reasons = [
    health.leaked ? "It appears in a known data leak, so people trying to break in may already have it." : "",
    health.weak ? "It is easy to guess: use at least 10 characters mixing capital and small letters, numbers and a symbol." : "",
  ].filter(Boolean)
  return send(to, health.leaked ? "Action needed: your Marz password was found in a data leak" : "Please choose a stronger Marz password", {
    preheader: health.leaked ? "Your password appears in a known data leak. Please change it." : "Your password is easy to guess. Please change it.",
    heading: health.leaked ? "Your password was found in a data leak" : "Your password is weak",
    intro: `Hello ${name}, you signed in to the Marz dashboard with a password that isn't safe. Please change it now.`,
    blocks: reasons.map((text) => ({ type: "text" as const, text })),
    button: { label: "Change my password", url: adminUrl("settings") },
    footnote: "We check this each time you sign in and remind you at most once a week until the password is changed. Your password itself is never sent anywhere.",
  })
}
