/**
 * One design for every Marz email: an Oxblood Ink header with MARZ in Rose Gold, a white card with a clear
 * heading, short paragraphs, detail tables, a code box or an order table, and a big Bordeaux button. Built
 * with tables and inline styles so it looks the same in Gmail, Outlook and phone mail apps; every email also
 * has a plain-text version.
 */

export type EmailBlock =
  | { type: "text"; text: string }
  | { type: "rows"; title?: string; rows: [label: string, value: string][] }
  | { type: "code"; label: string; value: string; note?: string }
  | { type: "items"; items: { name: string; detail?: string; quantity: number; price: string; subtotal: string }[]; total: string }
  | { type: "quote"; text: string }

export type Email = {
  /** Preview line shown next to the subject in the inbox. */
  preheader: string
  heading: string
  intro: string
  blocks?: EmailBlock[]
  button?: { label: string; url: string }
  /** Small print under the button. */
  footnote?: string
}

const INK = "#1A0A0E"
const BORDEAUX = "#4A1624"
const ROSE = "#C9957F"
const MUTED = "#5f4a50"
const LINE = "#ece8e9"
const SOFT = "#f7f7f8"

export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)
const br = (s: string) => escapeHtml(s).replace(/\r?\n/g, "<br>")

function blockHtml(block: EmailBlock) {
  switch (block.type) {
    case "text":
      return `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:${INK}">${br(block.text)}</p>`
    case "quote":
      return `<div style="margin:0 0 20px;padding:14px 16px;background:${SOFT};border-left:3px solid ${ROSE};border-radius:6px;font-size:15px;line-height:1.6;color:${INK}">${br(block.text)}</div>`
    case "rows":
      return `${block.title ? `<p style="margin:0 0 8px;font-size:12px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;color:${MUTED}">${escapeHtml(block.title)}</p>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 22px;border:1px solid ${LINE};border-radius:8px">
${block.rows
  .map(
    ([label, value], i) =>
      `<tr><td style="padding:11px 14px;width:38%;font-size:13px;color:${MUTED};vertical-align:top;${i ? `border-top:1px solid ${LINE};` : ""}">${escapeHtml(label)}</td><td style="padding:11px 14px;font-size:14px;color:${INK};font-weight:bold;vertical-align:top;${i ? `border-top:1px solid ${LINE};` : ""}">${br(value || "—")}</td></tr>`,
  )
  .join("\n")}
</table>`
    case "code":
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px;border-collapse:collapse"><tr><td style="padding:18px;background:${SOFT};border:1px solid ${LINE};border-radius:10px;text-align:center">
<p style="margin:0 0 8px;font-size:12px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;color:${MUTED}">${escapeHtml(block.label)}</p>
<p style="margin:0;font-family:Consolas,'Courier New',monospace;font-size:28px;font-weight:bold;letter-spacing:4px;color:${INK}">${escapeHtml(block.value)}</p>
${block.note ? `<p style="margin:10px 0 0;font-size:13px;color:${MUTED}">${escapeHtml(block.note)}</p>` : ""}
</td></tr></table>`
    case "items":
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 22px;border:1px solid ${LINE};border-radius:8px">
<tr style="background:${SOFT}"><td style="padding:10px 14px;font-size:12px;font-weight:bold;color:${MUTED}">Watch</td><td style="padding:10px 8px;font-size:12px;font-weight:bold;color:${MUTED};text-align:center">Qty</td><td style="padding:10px 14px;font-size:12px;font-weight:bold;color:${MUTED};text-align:right">Subtotal</td></tr>
${block.items
  .map(
    (item) =>
      `<tr><td style="padding:12px 14px;border-top:1px solid ${LINE};font-size:14px;color:${INK}"><strong>${escapeHtml(item.name)}</strong>${item.detail ? `<br><span style="font-size:12px;color:${MUTED}">${escapeHtml(item.detail)}</span>` : ""}<br><span style="font-size:12px;color:${MUTED}">${escapeHtml(item.price)} each</span></td><td style="padding:12px 8px;border-top:1px solid ${LINE};font-size:14px;color:${INK};text-align:center">${item.quantity}</td><td style="padding:12px 14px;border-top:1px solid ${LINE};font-size:14px;color:${INK};text-align:right;white-space:nowrap">${escapeHtml(item.subtotal)}</td></tr>`,
  )
  .join("\n")}
<tr><td colspan="2" style="padding:13px 14px;border-top:2px solid ${INK};font-size:14px;font-weight:bold;color:${INK}">Total</td><td style="padding:13px 14px;border-top:2px solid ${INK};font-size:16px;font-weight:bold;color:${BORDEAUX};text-align:right;white-space:nowrap">${escapeHtml(block.total)}</td></tr>
</table>`
  }
}

function blockText(block: EmailBlock) {
  switch (block.type) {
    case "text":
      return block.text
    case "quote":
      return `"${block.text}"`
    case "rows":
      return `${block.title ? `${block.title.toUpperCase()}\n` : ""}${block.rows.map(([l, v]) => `${l}: ${v || "-"}`).join("\n")}`
    case "code":
      return `${block.label}: ${block.value}${block.note ? `\n${block.note}` : ""}`
    case "items":
      return `${block.items.map((i, n) => `${n + 1}. ${i.name}${i.detail ? ` (${i.detail})` : ""} x${i.quantity}, ${i.price} each = ${i.subtotal}`).join("\n")}\nTOTAL: ${block.total}`
  }
}

/** The HTML and plain-text versions of an email. */
export function renderEmail(email: Email) {
  const blocks = email.blocks ?? []
  const html = `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(email.heading)}</title></head>
<body style="margin:0;padding:0;background:#f1f1f3;-webkit-text-size-adjust:100%">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escapeHtml(email.preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f1f3"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;border-collapse:separate;font-family:Arial,Helvetica,sans-serif">
<tr><td style="background:${INK};padding:22px 28px;border-radius:14px 14px 0 0"><span style="font-size:22px;letter-spacing:6px;font-weight:bold;color:${ROSE}">MARZ</span></td></tr>
<tr><td style="background:#ffffff;padding:30px 28px 28px;border:1px solid ${LINE};border-top:0;border-radius:0 0 14px 14px">
<h1 style="margin:0 0 10px;font-size:24px;line-height:1.25;color:${INK};font-weight:bold">${escapeHtml(email.heading)}</h1>
<p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:${MUTED}">${br(email.intro)}</p>
${blocks.map(blockHtml).join("\n")}
${
  email.button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 4px"><tr><td style="background:${BORDEAUX};border-radius:999px"><a href="${escapeHtml(email.button.url)}" style="display:inline-block;padding:15px 30px;font-size:14px;font-weight:bold;letter-spacing:1px;color:#ffffff;text-decoration:none;text-transform:uppercase">${escapeHtml(email.button.label)}</a></td></tr></table>
<p style="margin:12px 0 0;font-size:12px;line-height:1.5;color:${MUTED}">Or open this link: <a href="${escapeHtml(email.button.url)}" style="color:${BORDEAUX};word-break:break-all">${escapeHtml(email.button.url)}</a></p>`
    : ""
}
${email.footnote ? `<p style="margin:22px 0 0;padding-top:18px;border-top:1px solid ${LINE};font-size:13px;line-height:1.55;color:${MUTED}">${br(email.footnote)}</p>` : ""}
</td></tr>
<tr><td style="padding:18px 8px 0;text-align:center;font-size:12px;color:#8a7b7f">Marz watches · Every style, every day</td></tr>
</table></td></tr></table></body></html>`

  const text = [
    email.heading,
    "",
    email.intro,
    "",
    ...blocks.flatMap((b) => [blockText(b), ""]),
    ...(email.button ? [`${email.button.label}: ${email.button.url}`, ""] : []),
    ...(email.footnote ? [email.footnote, ""] : []),
    "Marz watches",
  ].join("\n")
  return { html, text }
}
