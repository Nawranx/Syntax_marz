"use client"

import { createContext, useContext, type ReactNode } from "react"
import type { Contact } from "@/lib/shop-types"

const EMPTY: Contact = {
  whatsapp: "",
  phone: "",
  email: "",
  address: "",
  mapUrl: "",
  hours: "",
  instagram: "",
  facebook: "",
  tiktok: "",
  youtube: "",
  x: "",
}

const ContactContext = createContext<Contact>(EMPTY)

/** Shares the shop's contact details (set in the dashboard under Contact) with client components. */
export function ContactProvider({ contact, children }: { contact: Contact; children: ReactNode }) {
  return <ContactContext.Provider value={contact}>{children}</ContactContext.Provider>
}

export function useContact() {
  return useContext(ContactContext)
}
