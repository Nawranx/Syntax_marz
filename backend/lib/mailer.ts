import nodemailer from "nodemailer"
import { smtpSettings } from "@/lib/env"
import { formatPrice } from "@/lib/money"
import { orderWhatsAppText, type OrderSummary } from "@/lib/order-message"

/**
 * Order emails through Gmail SMTP, configured only on the server (never sent to the browser): the Gmail
 * address and Google App Password come from .env / .env.local (SMTP_USER / SMTP_PASS, optional
 * ORDER_NOTIFY_EMAIL, SMTP_HOST, SMTP_PORT) or the lower-case names in .env (see lib/env.ts).
 */
function config() {
  const settings = smtpSettings()
  if (!settings.user || !settings.pass) return null
  return { ...settings, to: settings.to || settings.user }
}

export function mailConfigured() {
  return config() !== null
}

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)

function orderHtml(order: OrderSummary, when: string) {
  const rows = order.items
    .map(
      (item, i) => `<tr>
  <td style="padding:10px;border-bottom:1px solid #eee">${i + 1}. ${escape(item.name)}${item.colourName ? `<br><span style="color:#553940;font-size:12px">${escape(item.colourName)}</span>` : ""}</td>
  <td style="padding:10px;border-bottom:1px solid #eee;text-align:center">${item.quantity}</td>
  <td style="padding:10px;border-bottom:1px solid #eee;text-align:right">${formatPrice(item.unitPrice)}</td>
  <td style="padding:10px;border-bottom:1px solid #eee;text-align:right">${formatPrice(item.subtotal)}</td>
</tr>`,
    )
    .join("")
  const c = order.customer
  const field = (label: string, value: string) =>
    `<tr><td style="padding:4px 12px 4px 0;color:#553940;vertical-align:top">${label}</td><td style="padding:4px 0">${escape(value) || "—"}</td></tr>`
  return `<div style="font-family:Arial,sans-serif;color:#1A0A0E;max-width:640px">
  <div style="background:#1A0A0E;color:#C9957F;padding:18px 22px;font-size:20px;letter-spacing:3px;font-weight:bold">MARZ</div>
  <div style="padding:22px;background:#FFFFFF">
    <h2 style="margin:0 0 4px">New order ${escape(order.id)}</h2>
    <p style="margin:0 0 18px;color:#553940">${escape(when)}</p>
    <h3 style="margin:0 0 6px">Customer</h3>
    <table style="border-collapse:collapse;margin-bottom:18px">
      ${field("Name", c.name)}${field("Contact", c.phone)}${field("Email", c.email)}${field("Delivery address", c.address)}${field("Notes", c.notes)}
    </table>
    <h3 style="margin:0 0 6px">Products</h3>
    <table style="border-collapse:collapse;width:100%;background:#fff">
      <tr style="background:#4A1624;color:#E8CFC8"><th style="padding:10px;text-align:left">Product</th><th style="padding:10px">Qty</th><th style="padding:10px;text-align:right">Unit price</th><th style="padding:10px;text-align:right">Subtotal</th></tr>
      ${rows}
      <tr><td colspan="3" style="padding:12px 10px;text-align:right;font-weight:bold">TOTAL</td><td style="padding:12px 10px;text-align:right;font-weight:bold">${formatPrice(order.total)}</td></tr>
    </table>
  </div>
</div>`
}

type AccountEmail = {
  to: string
  name: string
  role: "ADMIN" | "STAFF"
  password: string
  /** "invite": welcome email for a new person; "reset": a new password for someone already invited. */
  kind: "invite" | "reset"
  invitedBy: string
  loginUrl: string
}

/** Welcome (or new password) email with the dashboard link and the password the system generated. */
export async function sendAccountEmail(mail: AccountEmail): Promise<boolean> {
  const settings = config()
  if (!settings) {
    console.warn(`[users] email to ${mail.to} not sent: set SMTP_USER and SMTP_PASS to send account emails.`)
    return false
  }
  const role = mail.role === "ADMIN" ? "Admin (full access)" : "Staff"
  const invite = mail.kind === "invite"
  const subject = invite ? "Welcome to the Marz dashboard" : "Your new Marz dashboard password"
  const intro = invite
    ? `${mail.invitedBy} invited you to the Marz shop dashboard as ${role}.`
    : `${mail.invitedBy} set a new password for your Marz dashboard account. Your previous password no longer works.`
  const text = `Hello ${mail.name},

${intro}

Sign in here: ${mail.loginUrl}
Email: ${mail.to}
Password: ${mail.password}

You can keep this password, or change it any time in the dashboard under Settings.
`
  const html = `<div style="font-family:Arial,sans-serif;color:#1A0A0E;max-width:560px">
  <div style="background:#1A0A0E;color:#C9957F;padding:18px 22px;font-size:20px;letter-spacing:3px;font-weight:bold">MARZ</div>
  <div style="padding:26px 22px;background:#FFFFFF;border:1px solid #eee">
    <h2 style="margin:0 0 10px;font-size:22px">${invite ? "Welcome" : "Your new password"}, ${escape(mail.name)}</h2>
    <p style="margin:0 0 20px;line-height:1.5;color:#553940">${escape(intro)}</p>
    <table style="border-collapse:collapse;margin:0 0 22px;background:#F7F7F8;width:100%">
      <tr><td style="padding:10px 14px;color:#553940;width:90px">Email</td><td style="padding:10px 14px;font-weight:bold">${escape(mail.to)}</td></tr>
      <tr><td style="padding:10px 14px;color:#553940">Password</td><td style="padding:10px 14px;font-weight:bold;font-family:Consolas,monospace;font-size:16px;letter-spacing:1px">${escape(mail.password)}</td></tr>
      <tr><td style="padding:10px 14px;color:#553940">Role</td><td style="padding:10px 14px">${escape(role)}</td></tr>
    </table>
    <a href="${escape(mail.loginUrl)}" style="display:inline-block;background:#C9957F;color:#1A0A0E;text-decoration:none;font-weight:bold;letter-spacing:1px;padding:14px 26px;border-radius:999px">SIGN IN TO YOUR DASHBOARD</a>
    <p style="margin:22px 0 0;font-size:13px;line-height:1.5;color:#553940">You can keep this password, or change it any time in the dashboard under Settings.</p>
  </div>
</div>`
  try {
    const transport = nodemailer.createTransport({ host: settings.host, port: settings.port, secure: settings.port === 465, auth: { user: settings.user, pass: settings.pass } })
    await transport.sendMail({ from: `"Marz" <${settings.user}>`, to: mail.to, subject, text, html })
    return true
  } catch (error) {
    console.error(`[users] email to ${mail.to} failed:`, error)
    return false
  }
}

/**
 * Email the shop about a new order. Returns whether it was sent; never throws, so a mail problem can't
 * lose an order (the order is already saved before this runs).
 */
export async function sendOrderEmail(order: OrderSummary): Promise<boolean> {
  const settings = config()
  if (!settings) {
    console.warn(`[orders] ${order.id} saved; email not sent: set SMTP_USER and SMTP_PASS in .env to receive order emails.`)
    return false
  }
  const when = new Date(order.createdAt).toLocaleString("en-MY", { dateStyle: "full", timeStyle: "short" })
  try {
    const transport = nodemailer.createTransport({
      host: settings.host,
      port: settings.port,
      secure: settings.port === 465,
      auth: { user: settings.user, pass: settings.pass },
    })
    await transport.sendMail({
      from: `"Marz orders" <${settings.user}>`,
      to: settings.to,
      replyTo: order.customer.email,
      subject: `New order ${order.id} · ${order.customer.name} · ${formatPrice(order.total)}`,
      text: `New order received ${when}\n\n${orderWhatsAppText(order)}`,
      html: orderHtml(order, when),
    })
    return true
  } catch (error) {
    console.error(`[orders] ${order.id} saved; email failed:`, error)
    return false
  }
}
