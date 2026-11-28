import { formatPrice } from "@/lib/money"

/** The parts of a saved order the WhatsApp message and the email need (shared by browser and server). */
export type OrderSummary = {
  id: string
  customer: { name: string; phone: string; email: string; address: string; notes: string }
  items: { name: string; colourName: string; quantity: number; unitPrice: number; subtotal: number }[]
  total: number
  createdAt: string
}

/** Plain-text order, as the customer sends it on WhatsApp. */
export function orderWhatsAppText(order: OrderSummary) {
  const lines = [
    "Hello! I would like to confirm my order.",
    "",
    `Order ID: ${order.id}`,
    "",
    "CUSTOMER DETAILS",
    `Name: ${order.customer.name}`,
    `Contact: ${order.customer.phone}`,
    `Email: ${order.customer.email}`,
    `Delivery Address: ${order.customer.address}`,
    "",
    "ORDER DETAILS",
    ...order.items.flatMap((item, i) => [
      `${i + 1}. ${item.name}${item.colourName ? ` (${item.colourName})` : ""}`,
      `Quantity: ${item.quantity}`,
      `Unit Price: ${formatPrice(item.unitPrice)}`,
      `Subtotal: ${formatPrice(item.subtotal)}`,
      "",
    ]),
    `TOTAL: ${formatPrice(order.total)}`,
    ...(order.customer.notes ? ["", `Additional Notes: ${order.customer.notes}`] : []),
    "",
    "Thank you!",
  ]
  return lines.join("\n")
}

/**
 * FREE WhatsApp Click-to-Chat link (https://wa.me/<number>?text=…): opens WhatsApp with the order typed in;
 * the customer presses Send. No WhatsApp API, token or paid service is involved.
 */
export function orderWhatsAppUrl(order: OrderSummary) {
  const number = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "")
  return `https://wa.me/${number}?text=${encodeURIComponent(orderWhatsAppText(order))}`
}
