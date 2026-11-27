import "server-only"
import nodemailer from "nodemailer"
import { smtpSettings } from "@/lib/backend-env"
import { formatPrice } from "@/lib/money"
import { orderWhatsAppText, type OrderSummary } from "@/lib/order-message"

/**
 * Order emails through Gmail SMTP, configured only on the server (never sent to the browser): the Gmail
 * address and Google App Password come from the frontend .env (SMTP_USER / SMTP_PASS, optional
 * ORDER_NOTIFY_EMAIL, SMTP_HOST, SMTP_PORT) or from backend/.env (see lib/backend-env.ts).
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
  <div style="padding:22px;background:#F6EFEB">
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
