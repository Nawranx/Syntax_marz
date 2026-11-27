"use client"

import { createContext, useContext, useState, type ReactNode } from "react"

type StyleState = {
  /** Selected style, 1-based. */
  style: number
  setStyle: (style: number) => void
  /** Whether the explorer plays through the styles by itself. Off once someone picks a style. */
  playing: boolean
  setPlaying: (playing: boolean | ((playing: boolean) => boolean)) => void
}

const StyleContext = createContext<StyleState | null>(null)

/** Selected style shared by the sections of a watch page. */
export function StyleProvider({ children }: { children: ReactNode }) {
  const [style, setStyle] = useState(1)
  const [playing, setPlaying] = useState(true)
  return <StyleContext.Provider value={{ style, setStyle, playing, setPlaying }}>{children}</StyleContext.Provider>
}

export function useWatchStyle() {
  const ctx = useContext(StyleContext)
  if (!ctx) throw new Error("useWatchStyle must be used inside <StyleProvider>")
  return ctx
}

/** Scroll the drag-to-explore section into view (after picking a style elsewhere on the page). */
export function scrollToExplorer() {
  document.getElementById("explore")?.scrollIntoView({ behavior: "smooth", block: "center" })
}
