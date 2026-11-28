/**
 * Plain shapes of database records as the pages and admin components use them (safe for the browser:
 * dates are ISO strings, prices plain numbers). The database itself is described in prisma/schema.prisma.
 */

export type OrderStatus = "new" | "pending" | "accepted"

/** One line of an order, with the product as it was when ordered. */
export type OrderItem = {
  slug: string
  name: string
  colour: number
  colourName: string
  image: string
  unitPrice: number
  quantity: number
  subtotal: number
}

export type Order = {
  /** ORD-YYYYMMDD-NNN */
  id: string
  status: OrderStatus
  customer: { name: string; phone: string; email: string; address: string; notes: string }
  items: OrderItem[]
  total: number
  currency: string
  emailSent: boolean
  createdAt: string
  updatedAt: string
}

export type Message = { id: string; name: string; email: string; message: string; createdAt: string; read: boolean }

export type BinKind = "product" | "collection" | "order" | "message" | "faq" | "hero-video" | "product-video"

/** Something in the recycle bin, ready to show. */
export type BinItem = {
  /** `<kind>:<record id>` */
  key: string
  kind: BinKind
  label: string
  details: string
  image?: string
  video?: string
  deletedAt: string
}

/** The shop's contact details (dashboard: Contact). Empty fields are not shown. */
export type Contact = {
  /** Digits with country code, e.g. 60123456789. */
  whatsapp: string
  phone: string
  email: string
  address: string
  mapUrl: string
  hours: string
  instagram: string
  facebook: string
  tiktok: string
  youtube: string
  x: string
}

export type Faq = { id: string; question: string; answer: string }

export type Policy = { id: "privacy" | "terms"; title: string; body: string; updatedAt: string | null }
