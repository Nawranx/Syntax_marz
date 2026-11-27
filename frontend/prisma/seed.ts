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
import { cloudinarySettings, databaseUrl } from "../lib/backend-env"
import { PrismaClient } from "../lib/generated/prisma/client"
import { DEFAULT_FEATURED, WATCH_COLLECTIONS, WATCH_LINES } from "../lib/watches"

const db = new PrismaClient({ adapter: new PrismaNeon({ connectionString: databaseUrl() }) })

const c = cloudinarySettings()
cloudinary.config({ cloud_name: c.cloudName, api_key: c.apiKey, api_secret: c.apiSecret, secure: true })

function uploadImage(path: string, publicId: string) {
  return readFile(join(process.cwd(), "public", path)).then(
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

try {
  await seedAdmin()
  await seedCollections()
  console.log("Products:")
  await seedProducts()
  console.log("Done.")
} finally {
  await db.$disconnect()
}
