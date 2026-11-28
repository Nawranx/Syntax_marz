"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  type ChartDataset,
  type ChartOptions,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js"
import { Bar, Chart, Doughnut, Line } from "react-chartjs-2"
import { ArrowDownRight, ArrowUpRight, ChevronRight } from "lucide-react"
import { BRAND } from "@/brand/brand"
import { formatPrice } from "@/lib/money"
import { cn } from "@/lib/utils"

ChartJS.register(ArcElement, BarController, BarElement, CategoryScale, Filler, Legend, LinearScale, LineController, LineElement, PointElement, Tooltip)
ChartJS.defaults.font.family = "Manrope, Helvetica, Arial, sans-serif"
ChartJS.defaults.font.size = 11
ChartJS.defaults.color = "rgba(26,10,14,0.6)"

export type Analytics = {
  daily: { date: string; orders: number; sales: number }[]
  monthly: { month: string; orders: number; sales: number }[]
  status: { new: number; pending: number; accepted: number }
  collections: { id: string; label: string; sales: number }[]
  topProducts: { slug: string; name: string; quantity: number; sales: number }[]
  thisMonth: { orders: number; sales: number; averageOrder: number }
  lastMonth: { orders: number; sales: number }
  salesChange: number
  ordersChange: number
  pricing: { priced: number; total: number }
}

const C = BRAND.colors
/** Dataset colours: brand Bordeaux and Rose Gold first, then the other brand tones. */
const PALETTE = [C.bordeaux, C.roseGold, C.duskMauve, C.plumGrey, C.waxMoss, "#c4a85a", "#7d5a63", "#a87a6b"]
const GRID = "rgba(26,10,14,0.07)"

const rgba = (hex: string, alpha: number) => {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`
}
const shortDay = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-LK", { day: "numeric", month: "short" })
const shortMonth = (ym: string) => new Date(`${ym}-01T00:00:00`).toLocaleDateString("en-LK", { month: "short", year: "2-digit" })
const money = (n: number) => formatPrice(n)

/* Shared chart settings, as in the ChartJS reference card: 650ms animation, legend on top with round
   markers, nearest-point tooltips, light solid grid. */
const LEGEND = { position: "top" as const, align: "start" as const, labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true, pointStyle: "circle" as const, padding: 16 } }
const TOOLTIP = { backgroundColor: C.ink, titleColor: C.blush, bodyColor: "#fff", padding: 10, cornerRadius: 8, boxPadding: 4 }
const BASE = { responsive: true, maintainAspectRatio: false, normalized: true, resizeDelay: 80, animation: { duration: 650 }, layout: { padding: 6 } } as const

/** One card, like the reference: title, a short description, the chart, and a link to the details. */
function Card({ title, description, href, children, className }: { title: string; description: string; href?: string; children: ReactNode; className?: string }) {
  return (
    <section
      className={cn(
        "flex flex-col rounded-2xl bg-white p-[18px] ring-1 ring-ink/[0.07] shadow-[0_10px_30px_-12px_rgb(26_10_14/0.16)] transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:shadow-[0_14px_40px_-12px_rgb(26_10_14/0.22)]",
        className,
      )}
    >
      <header className="mb-3.5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base leading-[1.15] font-semibold tracking-[-0.02em] text-light-black">{title}</h3>
          <p className="mt-[5px] text-[0.8125rem] leading-[1.35] text-dark-grey">{description}</p>
        </div>
        {href && (
          <Link href={href} aria-label={`Open ${title}`} className="grid size-7 shrink-0 place-items-center rounded-full text-dark-grey ring-1 ring-ink/[0.08] hover:text-bordeaux [&_svg]:size-4">
            <ChevronRight strokeWidth={1.75} />
          </Link>
        )}
      </header>
      <div className="relative min-h-[60px] flex-1">{children}</div>
    </section>
  )
}

/** Shown in place of a chart with nothing to plot yet. */
function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 grid place-items-center rounded-xl border border-dashed border-ink/15 bg-[#fafafa] px-6 text-center text-sm text-dark-grey">
      <p className="max-w-60">{children}</p>
    </div>
  )
}

function ChangeBadge({ value }: { value: number }) {
  const up = value >= 0
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold text-white tabular-nums [&_svg]:size-3.5", up ? "bg-[#2f7d4f]" : "bg-[#a3242f]")}>
      {up ? <ArrowUpRight strokeWidth={2.5} /> : <ArrowDownRight strokeWidth={2.5} />}
      {up ? "+" : ""}
      {value}%
    </span>
  )
}

/** Doughnut with its values listed beside it (below it on narrow cards), like the reference card. */
function DoughnutWithList({ items, format }: { items: { label: string; value: number }[]; format: (n: number) => string }) {
  const colours = items.map((_, i) => PALETTE[i % PALETTE.length])
  return (
    <div className="flex h-full flex-col gap-4 s:flex-row s:items-center">
      <ul className="grid shrink-0 grid-cols-2 gap-x-4 gap-y-1.5 s:w-[44%] s:max-w-[300px] s:grid-cols-1 s:gap-2.5">
        {items.map((item, i) => (
          <li key={item.label} className="flex min-w-0 items-center gap-2 text-[0.8125rem]">
            <span className="size-2.5 shrink-0 rounded-full ring-2 ring-ink/[0.06]" style={{ background: colours[i] }} />
            <span className="min-w-0 flex-1 truncate text-dark-grey">{item.label}</span>
            <span className="font-semibold text-light-black tabular-nums">{format(item.value)}</span>
          </li>
        ))}
      </ul>
      <div className="relative min-h-40 flex-1">
        <Doughnut
          data={{
            labels: items.map((i) => i.label),
            datasets: [
              {
                data: items.map((i) => i.value),
                backgroundColor: colours.map((c) => rgba(c, 0.86)),
                hoverBackgroundColor: colours.map((c) => rgba(c, 0.98)),
                borderColor: "#fff",
                borderWidth: 2,
                spacing: 2,
                hoverOffset: 10,
                borderRadius: 6,
              },
            ],
          }}
          options={{ ...BASE, cutout: "62%", plugins: { legend: { display: false }, tooltip: { ...TOOLTIP, callbacks: { label: (ctx) => ` ${ctx.label}: ${format(Number(ctx.raw))}` } } } }}
        />
      </div>
    </div>
  )
}

/**
 * Overview report: six chart cards from the database, styled after the ChartJS reference card (on white):
 * orders by status, 30-day sales, orders and sales by month, best sellers, sales by collection, and this
 * month against last month.
 */
export function OverviewCharts({ data, ordersHref, productsHref }: { data: Analytics; ordersHref: string; productsHref: string }) {
  const totalOrders = data.status.new + data.status.pending + data.status.accepted
  const acceptedRate = totalOrders ? Math.round((data.status.accepted / totalOrders) * 100) : 0
  const sales30 = data.daily.reduce((s, d) => s + d.sales, 0)
  const orders30 = data.daily.reduce((s, d) => s + d.orders, 0)
  const salesYear = data.monthly.reduce((s, m) => s + m.sales, 0)

  const cartesian = (moneyAxis: "y" | "y1"): ChartOptions<"line"> => ({
    ...BASE,
    interaction: { mode: "nearest", intersect: false },
    plugins: { legend: LEGEND, tooltip: TOOLTIP },
    scales: {
      x: { grid: { display: false }, ticks: { maxTicksLimit: 6 } },
      y: { beginAtZero: true, grid: { color: GRID }, ticks: { maxTicksLimit: 5, ...(moneyAxis === "y" ? { callback: (v) => money(Number(v)) } : { precision: 0 }) } },
      y1: { beginAtZero: true, position: "right", grid: { display: false }, ticks: { maxTicksLimit: 5, ...(moneyAxis === "y1" ? { callback: (v) => money(Number(v)) } : { precision: 0 }) } },
    },
  })

  return (
    <div className="grid gap-4 m:grid-cols-2 xl:grid-cols-3">
      {/* 1. Orders by status: doughnut with the values beside it */}
      <Card title="Orders by status" description={`Last 12 months · ${totalOrders} orders · ${acceptedRate}% accepted`} href={ordersHref}>
        <div className="h-56">
          {totalOrders ? (
            <DoughnutWithList
              items={[
                { label: "New", value: data.status.new },
                { label: "Pending", value: data.status.pending },
                { label: "Accepted", value: data.status.accepted },
              ]}
              format={(n) => String(n)}
            />
          ) : (
            <Empty>No orders yet. New, pending and accepted orders appear here.</Empty>
          )}
        </div>
      </Card>

      {/* 2. Sales, last 30 days: line with a light fill */}
      <Card title="Sales" description={`Last 30 days · ${money(sales30)} from ${orders30} ${orders30 === 1 ? "order" : "orders"}`} href={ordersHref}>
        <div className="relative h-56">
          {orders30 ? (
            <Line
              data={{
                labels: data.daily.map((d) => shortDay(d.date)),
                datasets: [
                  { label: "Sales", data: data.daily.map((d) => d.sales), borderColor: C.bordeaux, backgroundColor: rgba(C.bordeaux, 0.14), borderWidth: 2, fill: "origin", tension: 0.35, pointRadius: 3, pointHoverRadius: 5, yAxisID: "y" },
                  { label: "Orders", data: data.daily.map((d) => d.orders), borderColor: C.roseGold, backgroundColor: rgba(C.roseGold, 0.14), borderWidth: 2, fill: false, tension: 0.35, pointRadius: 3, pointHoverRadius: 5, yAxisID: "y1" },
                ],
              }}
              options={cartesian("y")}
            />
          ) : (
            <Empty>No orders in the last 30 days yet. Sales appear here day by day.</Empty>
          )}
        </div>
      </Card>

      {/* 3. Orders and sales by month: rounded bars with a sales line */}
      <Card title="Orders by month" description={`Last 12 months · ${money(salesYear)} in sales`} href={ordersHref}>
        <div className="relative h-56">
          {totalOrders ? (
            <Chart
              type="bar"
              data={{
                labels: data.monthly.map((m) => shortMonth(m.month)),
                datasets: [
                  { type: "bar" as const, label: "Orders", data: data.monthly.map((m) => m.orders), backgroundColor: C.roseGold, borderColor: C.roseGold, borderWidth: 2, borderRadius: 8, borderSkipped: false, yAxisID: "y" },
                  // A line on a bar chart (Chart.js mixed chart; its typings only allow one type per chart).
                  { type: "line", label: "Sales", data: data.monthly.map((m) => m.sales), borderColor: C.bordeaux, backgroundColor: rgba(C.bordeaux, 0.14), borderWidth: 2, tension: 0.35, pointRadius: 3, fill: false, yAxisID: "y1" } as unknown as ChartDataset<"bar">,
                ],
              }}
              options={cartesian("y1") as ChartOptions<"bar">}
            />
          ) : (
            <Empty>No orders yet. Each month&apos;s orders and sales appear here.</Empty>
          )}
        </div>
      </Card>

      {/* 4. Best sellers: rounded bars */}
      <Card title="Best sellers" description="Last 12 months · watches sold" href={productsHref}>
        <div className="relative h-56">
          {data.topProducts.length ? (
            <Bar
              data={{
                labels: data.topProducts.map((p) => p.name),
                datasets: [{ label: "Sold", data: data.topProducts.map((p) => p.quantity), backgroundColor: data.topProducts.map((_, i) => PALETTE[i % PALETTE.length]), borderWidth: 0, borderRadius: 8, borderSkipped: false }],
              }}
              options={{
                ...BASE,
                indexAxis: "y",
                interaction: { mode: "nearest", intersect: false },
                plugins: { legend: { display: false }, tooltip: TOOLTIP },
                scales: { x: { beginAtZero: true, grid: { color: GRID }, ticks: { precision: 0 } }, y: { grid: { display: false } } },
              }}
            />
          ) : (
            <Empty>No watches sold yet.</Empty>
          )}
        </div>
      </Card>

      {/* 5. Sales by collection: doughnut with values */}
      <Card title="Sales by collection" description="Last 12 months · share of sales" href={productsHref}>
        <div className="relative h-56">
          {data.collections.length ? (
            <DoughnutWithList items={data.collections.map((c) => ({ label: c.label, value: c.sales }))} format={money} />
          ) : (
            <Empty>No sales yet. Each collection&apos;s share appears here.</Empty>
          )}
        </div>
      </Card>

      {/* 6. This month against last month */}
      <Card title="Sales this month" description={`${data.pricing.priced} of ${data.pricing.total} watches have a price shown`} href={ordersHref}>
        <div className="grid h-56 content-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-4xl leading-none font-semibold tracking-[-0.02em] text-bordeaux tabular-nums">{money(data.thisMonth.sales)}</p>
            <ChangeBadge value={data.salesChange} />
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-xl bg-[#fafafa] p-3 ring-1 ring-ink/[0.06]">
              <p className="text-xs text-dark-grey">Last month</p>
              <p className="font-semibold tabular-nums">{money(data.lastMonth.sales)}</p>
            </div>
            <div className="rounded-xl bg-[#fafafa] p-3 ring-1 ring-ink/[0.06]">
              <p className="text-xs text-dark-grey">Average order</p>
              <p className="font-semibold tabular-nums">{money(data.thisMonth.averageOrder)}</p>
            </div>
            <div className="col-span-2 flex items-center justify-between rounded-xl bg-[#fafafa] p-3 ring-1 ring-ink/[0.06]">
              <span>
                <span className="block text-xs text-dark-grey">Orders this month</span>
                <span className="font-semibold tabular-nums">
                  {data.thisMonth.orders} <span className="font-normal text-dark-grey">vs {data.lastMonth.orders} last month</span>
                </span>
              </span>
              <ChangeBadge value={data.ordersChange} />
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}
