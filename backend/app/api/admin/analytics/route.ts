import { denyUnlessAdmin } from "@/lib/admin-auth"
import { failFrom } from "@/lib/admin-api"
import { db, toNumber } from "@/lib/db"
import { roundMoney } from "@/lib/money"

const TIME_ZONE = process.env.SHOP_TIMEZONE?.trim() || "Asia/Colombo"
const dayKey = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(date)
const monthKey = (date: Date) => dayKey(date).slice(0, 7)

/**
 * Dashboard charts, all from the database (orders in the recycle bin left out): daily orders and sales for
 * the last 30 days, monthly for the last 12 months, orders by status, sales by collection, best sellers,
 * this month against last month, and how many products have a price.
 */
export async function GET() {
  const denied = await denyUnlessAdmin()
  if (denied) return denied
  try {
    const since = new Date()
    since.setMonth(since.getMonth() - 12)
    since.setDate(1)
    const [orders, products, collections] = await Promise.all([
      db.order.findMany({
        where: { deletedAt: null, createdAt: { gte: since } },
        select: { createdAt: true, status: true, total: true, items: { select: { productSlug: true, productName: true, productId: true, quantity: true, subtotal: true } } },
      }),
      db.product.findMany({ where: { deletedAt: null }, select: { id: true, collectionId: true, price: true } }),
      db.collection.findMany({ where: { deletedAt: null }, select: { id: true, label: true } }),
    ])

    // Last 30 days, one point per day.
    const today = new Date()
    const days = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(today)
      d.setDate(d.getDate() - (29 - i))
      return dayKey(d)
    })
    const daily = new Map(days.map((d) => [d, { orders: 0, sales: 0 }]))
    // Last 12 months, one point per month.
    const months = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth() - (11 - i), 15)
      return monthKey(d)
    })
    const monthly = new Map(months.map((m) => [m, { orders: 0, sales: 0 }]))
    const status = { NEW: 0, PENDING: 0, ACCEPTED: 0 }
    const byProduct = new Map<string, { name: string; quantity: number; sales: number }>()
    const collectionOf = new Map(products.map((p) => [p.id, p.collectionId]))
    const byCollection = new Map<string, number>()

    for (const order of orders) {
      const total = toNumber(order.total)
      const day = daily.get(dayKey(order.createdAt))
      if (day) {
        day.orders += 1
        day.sales += total
      }
      const month = monthly.get(monthKey(order.createdAt))
      if (month) {
        month.orders += 1
        month.sales += total
      }
      status[order.status] += 1
      for (const item of order.items) {
        const entry = byProduct.get(item.productSlug) ?? { name: item.productName, quantity: 0, sales: 0 }
        entry.quantity += item.quantity
        entry.sales += toNumber(item.subtotal)
        byProduct.set(item.productSlug, entry)
        const collection = (item.productId && collectionOf.get(item.productId)) || "other"
        byCollection.set(collection, (byCollection.get(collection) ?? 0) + toNumber(item.subtotal))
      }
    }

    const thisMonth = monthly.get(months[11])!
    const lastMonth = monthly.get(months[10])!
    const change = (now: number, before: number) => (before > 0 ? roundMoney(((now - before) / before) * 100) : now > 0 ? 100 : 0)
    const label = (id: string) => collections.find((c) => c.id === id)?.label ?? "Other"

    return Response.json({
      daily: days.map((d) => ({ date: d, ...daily.get(d)!, sales: roundMoney(daily.get(d)!.sales) })),
      monthly: months.map((m) => ({ month: m, ...monthly.get(m)!, sales: roundMoney(monthly.get(m)!.sales) })),
      status: { new: status.NEW, pending: status.PENDING, accepted: status.ACCEPTED },
      collections: [...byCollection.entries()].map(([id, sales]) => ({ id, label: label(id), sales: roundMoney(sales) })).sort((a, b) => b.sales - a.sales),
      topProducts: [...byProduct.entries()]
        .map(([slug, p]) => ({ slug, name: p.name, quantity: p.quantity, sales: roundMoney(p.sales) }))
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 6),
      thisMonth: { orders: thisMonth.orders, sales: roundMoney(thisMonth.sales), averageOrder: thisMonth.orders ? roundMoney(thisMonth.sales / thisMonth.orders) : 0 },
      lastMonth: { orders: lastMonth.orders, sales: roundMoney(lastMonth.sales) },
      salesChange: change(thisMonth.sales, lastMonth.sales),
      ordersChange: change(thisMonth.orders, lastMonth.orders),
      pricing: { priced: products.filter((p) => toNumber(p.price) > 0).length, total: products.length },
    })
  } catch (error) {
    return failFrom(error)
  }
}
