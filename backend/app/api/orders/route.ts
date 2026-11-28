import { fail, failFrom, refreshSite } from "@/lib/admin-api"
import { db } from "@/lib/db"
import { Prisma } from "@/lib/generated/prisma/client"
import { sendOrderEmails } from "@/lib/mailer"
import { CURRENCY, roundMoney } from "@/lib/money"
import { orderInclude, toOrder } from "@/lib/orders"
import { sellingPrice } from "@/lib/pricing"

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE = /^\+?[\d\s()-]{7,20}$/
const KEY = /^[a-zA-Z0-9-]{8,64}$/
const MAX_LINES = 30
const MAX_QUANTITY = 20
const TIME_ZONE = process.env.SHOP_TIMEZONE?.trim() || "Asia/Colombo"

type Body = {
  key?: string
  customer?: Record<string, unknown>
  items?: { slug?: unknown; colour?: unknown; quantity?: unknown }[]
}

type Line = {
  productId: string
  productSlug: string
  productName: string
  colour: number
  colourName: string
  imageUrl: string
  imagePublicId: string | null
  unitPrice: number
  quantity: number
  subtotal: number
}

/** "20261127" for today in the shop's time zone. */
function day(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(date).replaceAll("-", "")
}

class StockError extends Error {}

const isUniqueError = (error: unknown) => error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"

async function findByKey(key: string) {
  return db.order.findUnique({ where: { key }, include: orderInclude })
}

/**
 * Place an order from the cart. Prices, names and photos come from the database (never from the browser);
 * the order and its lines are saved in one transaction with status NEW before anything else happens, then
 * the shop is emailed. The checkout key makes retries safe: the same key returns the order already saved.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as Body
    const key = String(body.key ?? "")
    if (!KEY.test(key)) return fail("Please refresh the page and try again.")

    // Already placed with this key (double click, retry after a lost response): return it as it is.
    const existing = await findByKey(key)
    if (existing) return Response.json({ order: toOrder(existing), duplicate: true })

    const field = (name: string, max: number) => String(body.customer?.[name] ?? "").trim().slice(0, max)
    const customer = {
      name: field("name", 120),
      phone: field("phone", 30),
      email: field("email", 200),
      address: field("address", 600),
      notes: field("notes", 1000),
    }
    const errors: Record<string, string> = {}
    if (!customer.name) errors.name = "Please enter your full name."
    if (!PHONE.test(customer.phone) || customer.phone.replace(/\D/g, "").length < 7) errors.phone = "Please enter a valid WhatsApp or contact number."
    if (!EMAIL.test(customer.email)) errors.email = "Please enter a valid email address."
    if (customer.address.length < 5) errors.address = "Please enter your full delivery address."
    if (Object.keys(errors).length) return Response.json({ error: "Please check the highlighted fields.", errors }, { status: 400 })

    const requested = Array.isArray(body.items) ? body.items.slice(0, MAX_LINES) : []
    const slugs = [...new Set(requested.map((line) => String(line.slug ?? "")))]
    const products = await db.product.findMany({
      where: { slug: { in: slugs }, deletedAt: null, collection: { deletedAt: null } },
      include: { images: { orderBy: { position: "asc" } } },
    })

    const lines: Line[] = []
    for (const line of requested) {
      const product = products.find((p) => p.slug === String(line.slug ?? ""))
      const quantity = Math.floor(Number(line.quantity))
      if (!product) return fail("A product in your cart is no longer available. Please review your cart.", 409)
      const price = sellingPrice(product)
      if (!price) return fail(`${product.name} is ordered by asking us on WhatsApp, so it can't be ordered online.`, 409)
      if (product.stock === 0) return fail(`${product.name} is out of stock. Please remove it from your cart.`, 409)
      if (!(quantity >= 1 && quantity <= MAX_QUANTITY)) return fail("Please check the quantities in your cart.")
      const colour = Math.min(Math.max(Math.floor(Number(line.colour)) || 1, 1), Math.max(product.images.length, 1))
      const merged = lines.find((l) => l.productId === product.id && l.colour === colour)
      if (merged) {
        merged.quantity = Math.min(merged.quantity + quantity, MAX_QUANTITY)
        merged.subtotal = roundMoney(merged.unitPrice * merged.quantity)
        continue
      }
      const image = product.images[colour - 1] ?? product.images[0]
      lines.push({
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        colour,
        colourName: image?.colourName ?? "",
        imageUrl: image?.url ?? "",
        imagePublicId: image?.publicId ?? null,
        unitPrice: price,
        quantity,
        subtotal: roundMoney(price * quantity),
      })
    }
    if (!lines.length) return fail("Your cart is empty.")
    const total = roundMoney(lines.reduce((sum, l) => sum + l.subtotal, 0))

    // Stock: the whole quantity of each tracked product must be available.
    const wanted = new Map<string, number>()
    for (const l of lines) wanted.set(l.productId, (wanted.get(l.productId) ?? 0) + l.quantity)
    for (const [id, quantity] of wanted) {
      const product = products.find((p) => p.id === id)!
      if (product.stock !== null && product.stock < quantity)
        return fail(`Only ${product.stock} ${product.name} ${product.stock === 1 ? "is" : "are"} left. Please lower the quantity in your cart.`, 409)
    }

    // Next number for today (orders in the recycle bin count too, so an id is never reused). Two orders at
    // the same moment can pick the same number: the unique id makes the second retry with the next one.
    const prefix = `ORD-${day(new Date())}-`
    let saved = null
    for (let attempt = 0; attempt < 5 && !saved; attempt++) {
      try {
        saved = await db.$transaction(async (tx) => {
          const last = await tx.order.findFirst({ where: { id: { startsWith: prefix } }, orderBy: { id: "desc" }, select: { id: true } })
          const next = (Number(last?.id.slice(prefix.length)) || 0) + 1
          // Take the watches out of stock in the same transaction (only if still enough: two orders can't both
          // take the last one).
          for (const [id, quantity] of wanted) {
            const product = products.find((p) => p.id === id)!
            if (product.stock === null) continue
            const { count } = await tx.product.updateMany({ where: { id, stock: { gte: quantity } }, data: { stock: { decrement: quantity } } })
            if (!count) throw new StockError(product.name)
          }
          return tx.order.create({
            data: {
              id: `${prefix}${String(next).padStart(3, "0")}`,
              key,
              customerName: customer.name,
              customerPhone: customer.phone,
              customerEmail: customer.email,
              deliveryAddress: customer.address,
              notes: customer.notes,
              total,
              currency: CURRENCY,
              items: { create: lines },
            },
            include: orderInclude,
          })
        })
      } catch (error) {
        if (error instanceof StockError) return fail(`${error.message} just sold out. Please review your cart.`, 409)
        if (!isUniqueError(error)) throw error
        // Same key placed meanwhile (a parallel retry): return that order.
        const again = await findByKey(key)
        if (again) return Response.json({ order: toOrder(again), duplicate: true })
      }
    }
    if (!saved) return fail("We couldn't save your order. Please try again.", 503)

    // The order is saved: email the shop (a mail problem never loses the order).
    const order = toOrder(saved)
    // Team notification (emailSent) and the customer's confirmation.
    const emailSent = await sendOrderEmails(order)
    if (emailSent) await db.order.update({ where: { id: order.id }, data: { emailSent: true } }).catch(() => {})
    refreshSite()
    return Response.json({ order: { ...order, emailSent } })
  } catch (error) {
    return failFrom(error)
  }
}
