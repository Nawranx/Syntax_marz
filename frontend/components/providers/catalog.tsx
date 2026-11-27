"use client"

import { createContext, useContext, type ReactNode } from "react"
import type { Catalog } from "@/lib/catalog-shared"

const CatalogContext = createContext<Catalog | null>(null)

/** Shares the shop's collections and watches (built-in and admin-added) with client components. */
export function CatalogProvider({ catalog, children }: { catalog: Catalog; children: ReactNode }) {
  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>
}

export function useCatalog() {
  const catalog = useContext(CatalogContext)
  if (!catalog) throw new Error("useCatalog must be used inside <CatalogProvider>")
  return catalog
}
