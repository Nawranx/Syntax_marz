/**
 * Fills a new database: the admin account (from ADMIN_EMAIL / ADMIN_PASSWORD), the three original collections
 * and the 16 original watches, whose photos are uploaded to Cloudinary. Safe to run again: whatever already
 * exists is left as it is. Run with `bun run db:seed`.
 */
import { randomBytes, scryptSync } from "node:crypto"
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { PrismaNeon } from "@prisma/adapter-neon"
import { v2 as cloudinary } from "cloudinary"
import { cloudinarySettings, databaseUrl } from "../lib/env"
import { PrismaClient } from "../lib/generated/prisma/client"
import { DEFAULT_FEATURED, WATCH_COLLECTIONS, WATCH_LINES } from "../../frontend/lib/watches"

const db = new PrismaClient({ adapter: new PrismaNeon({ connectionString: databaseUrl() }) })

const c = cloudinarySettings()
cloudinary.config({ cloud_name: c.cloudName, api_key: c.apiKey, api_secret: c.apiSecret, secure: true })

function uploadImage(path: string, publicId: string) {
  return readFile(join(process.cwd(), "..", "frontend", "public", path)).then(
    (buffer) =>
      new Promise<{ url: string; publicId: string; width: number; height: number }>((resolve, reject) => {
        cloudinary.uploader
          .upload_stream({ public_id: publicId, resource_type: "image", overwrite: true }, (error, result) =>
            error || !result ? reject(error) : resolve({ url: result.secure_url, publicId: result.public_id, width: result.width, height: result.height }),
          )
          .end(buffer)
      }),
  )
}

async function seedAdmin() {
  if (await db.admin.count()) return console.log("Admin: already set up")
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD?.trim()
  if (!email || !password) return console.log("Admin: skipped (set ADMIN_EMAIL and ADMIN_PASSWORD in .env)")
  const salt = randomBytes(16).toString("hex")
  const passwordHash = scryptSync(password, salt, 64).toString("hex")
  const local = email.split("@")[0] ?? "Admin"
  const name = process.env.ADMIN_NAME?.trim() || local[0].toUpperCase() + local.slice(1)
  await db.admin.create({ data: { name, email, passwordHash, salt } })
  console.log(`Admin: created for ${email}`)
}

async function seedCollections() {
  for (const [position, line] of WATCH_LINES.entries()) {
    await db.collection.upsert({
      where: { id: line.id },
      update: {},
      create: { id: line.id, label: line.label, tagline: line.tagline, builtIn: true, position },
    })
  }
  console.log(`Collections: ${WATCH_LINES.length} ready`)
}

async function seedProducts() {
  for (const [position, watch] of WATCH_COLLECTIONS.entries()) {
    if (await db.product.findUnique({ where: { slug: watch.slug }, select: { id: true } })) {
      console.log(`  ${watch.name}: already there`)
      continue
    }
    const images = await Promise.all(watch.images.map((src, i) => uploadImage(src, `marz/products/${watch.slug}/${i + 1}`)))
    await db.product.create({
      data: {
        slug: watch.slug,
        name: watch.name,
        tagline: watch.tagline,
        description: watch.description,
        collectionId: watch.line,
        featured: DEFAULT_FEATURED.includes(watch.slug),
        builtIn: true,
        position,
        images: {
          create: images.map((image, i) => ({ ...image, colourName: watch.colours[i] ?? null, position: i })),
        },
      },
    })
    console.log(`  ${watch.name}: added with ${images.length} photos`)
  }
}

/** Starter FAQs: how ordering on this site works. Edit them in the dashboard (FAQ). */
const FAQS = [
  {
    question: "How do I order a watch?",
    answer:
      "Choose a watch and its colour, add it to your cart and press Checkout. Fill in your name, WhatsApp number, email and delivery address, then submit. Your order is saved and you can send it to us on WhatsApp in one tap to confirm it.",
  },
  {
    question: "Do I pay on the website?",
    answer: "No. After you submit your order, we confirm the details, payment and delivery with you directly on WhatsApp.",
  },
  {
    question: "Can I choose the colour?",
    answer: "Yes. Most models come in several colours. Pick the one you like on the watch's page before adding it to your cart.",
  },
  {
    question: "Why does a watch say “Price on request”?",
    answer: "We haven't listed a price for it online yet. Tap “Ask for price” and we'll reply on WhatsApp.",
  },
  {
    question: "Can I save watches for later?",
    answer: "Yes. Tap the heart on any watch to add it to your wishlist. It stays in this browser until you remove it.",
  },
  {
    question: "How can I contact you?",
    answer: "Message us on WhatsApp with the button at the bottom of every page, or send us a message from the Get in touch page.",
  },
]

/** Starter policy text: review and adapt it in the dashboard (FAQ → Policies) before relying on it. */
const POLICIES = [
  {
    id: "privacy",
    title: "Privacy policy",
    body: `## What we collect
When you place an order we collect your name, WhatsApp or contact number, email address, delivery address and any notes you add, together with the watches you ordered. When you use the Get in touch page we collect your name, email address and message.

## How we use it
We use these details only to process and deliver your order, to reply to your messages and to contact you about your order. We do not sell your details.

## How we store it
Orders and messages are stored securely in our database. Order notifications are sent to our shop email. When you choose "Send Order via WhatsApp", your order details are sent through WhatsApp by you.

## Your browser
Your cart and wishlist are kept in your own browser (local storage) so they stay while you shop. We do not use advertising cookies.

## Your rights
You can ask us to see, correct or delete the personal details we hold about you. Contact us through the Get in touch page or on WhatsApp.`,
  },
  {
    id: "terms",
    title: "Terms and conditions",
    body: `## Orders
Submitting an order on this website is a request to buy. Your order is confirmed once we have agreed the details, payment and delivery with you on WhatsApp.

## Prices
Prices are shown in Malaysian ringgit (RM). Watches marked "Price on request" can be ordered by asking us on WhatsApp. We may correct a price that is shown in error before your order is confirmed.

## Colours and photos
We show each colour as accurately as we can. The colour on your screen may differ slightly from the watch itself.

## Changes
We may update these terms from time to time. The version on this page applies to orders placed while it is shown.

## Contact
Questions about these terms? Contact us through the Get in touch page or on WhatsApp.`,
  },
]

async function seedContent() {
  if ((await db.faq.count()) === 0) {
    await db.faq.createMany({ data: FAQS.map((f, position) => ({ ...f, position })) })
    console.log(`FAQ: ${FAQS.length} questions added`)
  } else console.log("FAQ: already there")
  for (const policy of POLICIES) {
    const existing = await db.policyPage.findUnique({ where: { id: policy.id } })
    if (!existing) await db.policyPage.create({ data: policy })
  }
  console.log("Policies: ready")
  // Contact details start empty (or with the WhatsApp number the frontend used before), to fill in the dashboard.
  const whatsapp = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "")
  await db.contactSettings.upsert({ where: { id: "contact" }, update: {}, create: { id: "contact", whatsapp } })
  console.log("Contact details: ready")
}

try {
  await seedAdmin()
  await seedCollections()
  console.log("Products:")
  await seedProducts()
  await seedContent()
  console.log("Done.")
} finally {
  await db.$disconnect()
}
