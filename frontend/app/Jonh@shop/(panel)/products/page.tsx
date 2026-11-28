import { Suspense } from "react"
import type { Metadata } from "next"
import { ProductsManager } from "@/components/admin/products-manager"
import { getFreshCatalog } from "@/lib/catalog"

export const metadata: Metadata = { title: "Products" }

export default async function AdminProductsPage() {
  const { watches, collections } = await getFreshCatalog()
  return (
    <Suspense>
      <ProductsManager watches={watches} collections={collections} />
    </Suspense>
  )
}
