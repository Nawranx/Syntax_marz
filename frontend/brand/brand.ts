/**
 * MARZ brand (guidelines v2): name, palette and logo files. The colours match brand.css (which styles the
 * site); use these hex values only where CSS cannot be read, like the web manifest or the theme colour.
 */
export const BRAND = {
  name: "Marz",
  colors: {
    ink: "#1A0A0E",
    porcelain: "#F6EFEB",
    bordeaux: "#4A1624",
    roseGold: "#C9957F",
    blush: "#E8CFC8",
    duskMauve: "#BFA2A7",
    plumGrey: "#553940",
    waxMoss: "#4B4A2C",
  },
  /**
   * Logo files in /public/logos, copied from the brand kit (02_Logos/A_No-Background_Transparent/SVG).
   * Rose Gold on dark (Oxblood Ink or Bordeaux), Bordeaux on light (Porcelain). Never redrawn or recoloured.
   */
  logos: {
    /** Website header: horizontal logo in Rose Gold on Oxblood Ink. */
    horizontalOnDark: { src: "/logos/marz-horizontal-rose-gold.svg", width: 535, height: 116 },
    horizontalOnLight: { src: "/logos/marz-horizontal-bordeaux.svg", width: 535, height: 116 },
    /** Stacked logo (primary): centred layouts. */
    onLight: { src: "/logos/marz-stacked-bordeaux.svg", width: 367, height: 255 },
    onDark: { src: "/logos/marz-stacked-rose-gold.svg", width: 367, height: 255 },
    /** Icon mark alone, for small spaces. */
    markOnDark: { src: "/logos/marz-icon-rose-gold.svg", width: 205, height: 116 },
    markOnLight: { src: "/logos/marz-icon-bordeaux.svg", width: 205, height: 116 },
  },
} as const

export type BrandColor = keyof typeof BRAND.colors
