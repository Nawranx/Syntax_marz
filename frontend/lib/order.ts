import { localPath } from "@/lib/site"
import { type Watch, watchPath } from "@/lib/watches"

/** WhatsApp number that receives orders, digits only with the country code (`6591234567`). Set in `.env`. */
const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "")
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "")

/**
 * WhatsApp chat link that orders one watch: opens a chat with the shop and a message naming the product,
 * its line, the chosen colour (1-based, when given) with its photo, and a link back to its page.
 * Without a number set, WhatsApp asks who to send it to.
 */
export function whatsappOrderUrl(watch: Watch, colour?: number, intent: "order" | "price" = "order") {
  const page = SITE_URL ? `${SITE_URL}${localPath(watchPath(watch.slug))}` : ""
  const name = colour ? watch.colours[colour - 1] : undefined
  const photo = colour && SITE_URL ? `${SITE_URL}${watch.images[colour - 1]}` : ""
  const text = [
    `Hello Marz, ${intent === "price" ? "could you tell me the price of" : "I would like to order"} the ${watch.name} (${watch.kicker} line)${name ? `, colour: ${name}` : ""}${intent === "price" ? "?" : "."}`,
    photo && `Photo: ${photo}`,
    page,
  ]
    .filter(Boolean)
    .join("\n")
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`
}

/** WhatsApp chat link with the shop, for general questions (floating WhatsApp button). */
export function whatsappChatUrl() {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Hello Marz, I have a question about your watches.")}`
}

/** WhatsApp chat link with the shop and any prefilled message (the Get in touch form). */
export function whatsappMessageUrl(text: string) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`
}
