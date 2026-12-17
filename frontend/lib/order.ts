import { localPath } from "@/lib/site"
import { type Watch, watchPath } from "@/lib/watches"

/** wa.me link to the shop's WhatsApp number (from the dashboard's Contact page; digits only). */
const wa = (number: string, text: string) => `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "")

/**
 * WhatsApp chat link that orders one watch: opens a chat with the shop and a message naming the product,
 * its line, the chosen colour (1-based, when given) with its photo, and a link back to its page.
 * Without a number set, WhatsApp asks who to send it to.
 */
export function whatsappOrderUrl(number: string, watch: Watch, colour?: number, intent: "order" | "price" = "order") {
  const page = SITE_URL ? `${SITE_URL}${localPath(watchPath(watch.slug))}` : ""
  const name = colour ? watch.colours[colour - 1] : undefined
  // Photos from the dashboard are full Cloudinary addresses; only paths on this site get the site address in front.
  const image = colour ? watch.images[colour - 1] : undefined
  const photo = !image ? "" : /^https?:\/\//.test(image) ? image : SITE_URL ? `${SITE_URL}${image}` : ""
  const text = [
    `Hello Marz, ${intent === "price" ? "could you tell me the price of" : "I would like to order"} the ${watch.name} (${watch.kicker} line)${name ? `, colour: ${name}` : ""}${intent === "price" ? "?" : "."}`,
    photo && `Photo: ${photo}`,
    page,
  ]
    .filter(Boolean)
    .join("\n")
  return wa(number, text)
}

/** WhatsApp chat link with the shop, for general questions (floating WhatsApp button). */
export function whatsappChatUrl(number: string) {
  return wa(number, "Hello Marz, I have a question about your watches.")
}

/** WhatsApp chat link with the shop and any prefilled message (the Get in touch form). */
export function whatsappMessageUrl(number: string, text: string) {
  return wa(number, text)
}
