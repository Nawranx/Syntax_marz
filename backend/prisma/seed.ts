/**
 * Fills the database from prisma/seed-data.json: the admin account, collections, products (with their
 * Cloudinary photos, prices, stock and product-page text), FAQs, policies and contact details.
 * Safe to run again: whatever already exists is left as it is (nothing is overwritten or deleted).
 * Run in the backend folder: bun run db:seed
 */
import { randomBytes, scryptSync } from "node:crypto"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { PrismaNeon } from "@prisma/adapter-neon"
import { databaseUrl } from "../lib/env"
import { PrismaClient, type AdminRole, type VideoMode } from "../lib/generated/prisma/client"

type SeedData = {
  admin: { name: string; email: string; password: string; role: AdminRole }
  collections: { id: string; label: string; tagline: string; builtIn: boolean; position: number }[]
  products: {
    slug: string
    name: string
    tagline: string
    description: string
    collection: string
    showPrice: boolean
    price: number | null
    salePrice: number | null
    stock: number | null
    featured: boolean
    builtIn: boolean
    position: number
    videoMode: VideoMode
    page: { headline: string | null; intro: string | null; story: string | null; craftHeading: string | null; craftText: string | null; spec: string | null }
    images: { url: string; publicId: string; colourName: string | null; width: number | null; height: number | null }[]
  }[]
  faqs: { question: string; answer: string }[]
  policies: { id: string; title: string; body: string }[]
  contact: Record<string, string>
}

const data = JSON.parse(readFileSync(join(import.meta.dirname, "seed-data.json"), "utf8")) as SeedData
const db = new PrismaClient({ adapter: new PrismaNeon({ connectionString: databaseUrl() }) })

async function seedAdmin() {
  const { name, email, password, role } = data.admin
  const address = email.trim().toLowerCase()
  if (await db.admin.findUnique({ where: { email: address } })) return console.log(`Admin: ${address} already exists (password unchanged)`)
  const salt = randomBytes(16).toString("hex")
  await db.admin.create({ data: { name, email: address, role, salt, passwordHash: scryptSync(password, salt, 64).toString("hex") } })
  console.log(`Admin: created ${address} (${role})`)
}

async function seedCollections() {
  for (const c of data.collections) await db.collection.upsert({ where: { id: c.id }, update: {}, create: c })
  console.log(`Collections: ${data.collections.length} ready`)
}

async function seedProducts() {
  let added = 0
  for (const p of data.products) {
    if (await db.product.findUnique({ where: { slug: p.slug }, select: { id: true } })) continue
    await db.product.create({
      data: {
        slug: p.slug,
        name: p.name,
        tagline: p.tagline,
        description: p.description,
        collectionId: p.collection,
        showPrice: p.showPrice,
        price: p.price,
        salePrice: p.salePrice,
        stock: p.stock,
        featured: p.featured,
        featuredAt: p.featured ? new Date() : null,
        builtIn: p.builtIn,
        position: p.position,
        videoMode: p.videoMode,
        ...p.page,
        images: { create: p.images.map((image, position) => ({ ...image, position })) },
      },
    })
    added++
  }
  console.log(`Products: ${added} added, ${data.products.length - added} already there`)
}

async function seedContent() {
  if ((await db.faq.count()) === 0) {
    await db.faq.createMany({ data: data.faqs.map((f, position) => ({ ...f, position })) })
    console.log(`FAQ: ${data.faqs.length} added`)
  } else console.log("FAQ: already there")
  for (const policy of data.policies) await db.policyPage.upsert({ where: { id: policy.id }, update: {}, create: policy })
  console.log("Policies: ready")
  await db.contactSettings.upsert({ where: { id: "contact" }, update: {}, create: { id: "contact", ...data.contact } })
  console.log("Contact details: ready")
}

try {
  await seedAdmin()
  await seedCollections()
  await seedProducts()
  await seedContent()
  console.log("Done.")
} finally {
  await db.$disconnect()
}
