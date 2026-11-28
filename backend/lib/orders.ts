import { db, toNumber } from "@/lib/db"
import type { OrderStatus as DbStatus, Prisma } from "@/lib/generated/prisma/client"
import type { Order, OrderStatus } from "@/lib/shop-types"

export const STATUS_FROM_DB: Record<DbStatus, OrderStatus> = { NEW: "new", PENDING: "pending", ACCEPTED: "accepted" }
export const STATUS_TO_DB: Record<OrderStatus, DbStatus> = { new: "NEW", pending: "PENDING", accepted: "ACCEPTED" }

export const orderInclude = { items: { orderBy: { id: "asc" } } } satisfies Prisma.OrderInclude

type OrderRow = Prisma.OrderGetPayload<{ include: typeof orderInclude }>

/** A database order as the pages, emails and WhatsApp message use it. */
export function toOrder(row: OrderRow): Order {
  return {
    id: row.id,
    status: STATUS_FROM_DB[row.status],
    customer: { name: row.customerName, phone: row.customerPhone, email: row.customerEmail, address: row.deliveryAddress, notes: row.notes },
    items: row.items.map((item) => ({
      slug: item.productSlug,
      name: item.productName,
      colour: item.colour,
      colourName: item.colourName,
      image: item.imageUrl,
      unitPrice: toNumber(item.unitPrice),
      quantity: item.quantity,
      subtotal: toNumber(item.subtotal),
    })),
    total: toNumber(row.total),
    currency: row.currency,
    emailSent: row.emailSent,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

/** Orders not in the recycle bin, newest first (all of them, or the latest `take`). */
export async function listOrders(take?: number) {
  const rows = await db.order.findMany({ where: { deletedAt: null }, orderBy: { createdAt: "desc" }, include: orderInclude, take })
  return rows.map(toOrder)
}

/** Order counts per status and total order value, from the database (recycle bin left out). */
export async function orderStats() {
  const [groups, sum] = await Promise.all([
    db.order.groupBy({ by: ["status"], where: { deletedAt: null }, _count: { _all: true } }),
    db.order.aggregate({ where: { deletedAt: null }, _sum: { total: true } }),
  ])
  const counts: Record<OrderStatus, number> = { new: 0, pending: 0, accepted: 0 }
  for (const g of groups) counts[STATUS_FROM_DB[g.status]] = g._count._all
  return { ...counts, total: counts.new + counts.pending + counts.accepted, value: toNumber(sum._sum.total) }
}

export type OrderStats = Awaited<ReturnType<typeof orderStats>>
