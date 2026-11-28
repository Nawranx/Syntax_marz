import collection from "@/lib/data/collection.json"
import { COLOURS, STORIES, type WatchStory } from "@/lib/watch-stories"

/**
 * The 16 original Marz models (copy, colours and local photos). They seed the database (`bun run db:seed`,
 * which uploads the photos to Cloudinary); the shop itself reads products from the database (lib/catalog.ts).
 */

/** Every product shows this many photos (one per colour): on its card, in its gallery and on its page. */
export const PHOTOS_PER_WATCH = 6

/** Collection id: the three built-in lines, or a collection created in the admin. */
export type WatchLine = string

export const WATCH_LINES: { id: WatchLine; label: string; tagline: string }[] = [
  { id: "marz", label: "Marz", tagline: "The signature line" },
  { id: "resident", label: "Resident", tagline: "Everyday elegance" },
  { id: "kd-dadz", label: "KD-Dadz", tagline: "Clean, modern classics" },
]

type WatchCopy = {
  name: string
  line: WatchLine
  tagline: string
  description: string
  /**
   * Which numbered photos of `public/images/watches/<slug>/` to show, in order (for example `[1, 4, 7]`).
   * Without it, the first six are used.
   */
  photos?: number[]
}

export type Watch = WatchCopy & {
  /** Database id (lib/catalog.ts); the built-in list below has none. */
  id?: string
  slug: string
  /** Line label shown above the name. */
  kicker: string
  /** Main photo (first of `images`). */
  image: string
  /** The product's own photos, one per colour: `PHOTOS_PER_WATCH` of them (fewer only if the model has fewer). */
  images: string[]
  /** Colour name of each photo in `images`. */
  colours: string[]
  /** Product page copy. */
  story: WatchStory
  /** Shown in the home page and menu "Featured" (set in the admin). */
  featured: boolean
  /** Added in the admin (editable and deletable there); built-in models come from the photo manifest. */
  custom?: boolean
  /** What a customer pays (the discount price when there is one). None: price hidden, ordered on WhatsApp. */
  price?: number
  /** Price before the discount, when discounted. */
  originalPrice?: number
  /** "-N%" discount (0 or none without one). */
  discountPercent?: number
  /** Watches in stock; null or none = not tracked; 0 = out of stock. */
  stock?: number | null
  /** Price settings as entered in the admin. */
  pricing?: { showPrice: boolean; price: number | null; salePrice: number | null }
}

/** Display copy per model, in menu order. Models in the manifest without copy still appear, with generic text. */
const COPY: Record<string, WatchCopy> = {
  "marz-onyx": {
    name: "Marz Onyx",
    line: "marz",
    tagline: "Polished steel, framed in black",
    description:
      "A bold round case with a black inner bezel ring around a sunray dial, slim baton markers and a date window at six o’clock, on a three-link steel bracelet.",
  },
  "marz-jubilee": {
    name: "Marz Jubilee",
    line: "marz",
    tagline: "Fluted bezel, five-link bracelet",
    description:
      "A fluted steel bezel and five-link bracelet frame a sunray dial with luminous markers, a minute track and a date at three o’clock. Japanese quartz movement, water resistant.",
  },
  "marz-orient": {
    name: "Marz Orient",
    line: "marz",
    tagline: "Textured dial, sporting lines",
    description:
      "A horizontally striped dial with faceted luminous markers, a minute track and a date window, set in a sculpted steel case on a solid link bracelet.",
  },
  "resident-classic": {
    name: "Resident Classic",
    line: "resident",
    tagline: "Integrated bracelet, grid-textured dial",
    description:
      "A tonneau-shaped case flows into an integrated link bracelet. The grid-textured dial carries applied baton markers and a fine minute track.",
  },
  "resident-elite": {
    name: "Resident Elite",
    line: "resident",
    tagline: "Slim, polished and timeless",
    description:
      "A slim round case on a fine multi-link bracelet, with a sunray dial, long baton markers and dauphine hands. Quartz movement.",
  },
  "resident-prime": {
    name: "Resident Prime",
    line: "resident",
    tagline: "Roman numerals, two-tone steel",
    description:
      "A wide polished bezel surrounds a textured dial with round luminous markers and a Roman-numeral chapter ring, on an integrated two-tone bracelet.",
  },
  "resident-radiant": {
    name: "Resident Radiant",
    line: "resident",
    tagline: "A fine bezel, a clear dial",
    description:
      "A thin bezel opens up a large sunray dial with polished baton markers, on a supple two-tone bracelet. Quartz movement.",
  },
  "resident-halo": {
    name: "Resident Halo",
    line: "resident",
    tagline: "An inner ring of light",
    description:
      "A delicate round case with a sunray dial, an inner chapter ring and slim markers, on a softly rounded link bracelet. Quartz movement.",
  },
  "resident-grace": {
    name: "Resident Grace",
    line: "resident",
    tagline: "Stone-set markers, petite case",
    description:
      "A petite round case with a stone-set hour track on a soft-toned dial, finished with a two-tone link bracelet. Quartz movement.",
  },
  "resident-icon": {
    name: "Resident Icon",
    line: "resident",
    tagline: "A cushion case with presence",
    description:
      "A rounded square case with a sunray dial and polished baton markers, on a two-tone multi-link bracelet. Quartz movement.",
  },
  "resident-charm": {
    name: "Resident Charm",
    line: "resident",
    tagline: "A soft oval silhouette",
    description:
      "An elongated oval case with a sunray dial and slim baton markers, on a polished five-link bracelet.",
  },
  "resident-edge": {
    name: "Resident Edge",
    line: "resident",
    tagline: "Rectangular case, jewelled dial",
    description:
      "A faceted rectangular case with a sunray dial, stone accents at twelve and six o’clock and polished stud markers, on a ridged link bracelet.",
  },
  "resident-lbg-gold": {
    name: "Resident LBG Gold",
    line: "resident",
    tagline: "Gold-tone case, leather strap",
    description:
      "A polished gold-tone case with a sunray dial, a dotted minute track and slim markers, on a black leather strap. Quartz movement.",
  },
  "resident-lbg-silver": {
    name: "Resident LBG Silver",
    line: "resident",
    tagline: "Steel case, leather strap",
    description:
      "A polished steel case with faceted markers, a dotted minute track and contrasting hands, on a black leather strap. Quartz movement.",
  },
  "kd-dadz-onyx": {
    name: "KD-Dadz Onyx",
    line: "kd-dadz",
    tagline: "A black ring, a sharp date",
    description:
      "A polished steel case with a black inner bezel ring, a sunray dial, baton markers and a date window, on a three-link steel bracelet.",
  },
  "kd-dadz-prime": {
    name: "KD-Dadz Prime",
    line: "kd-dadz",
    tagline: "Clean dial, leather strap",
    description:
      "A rounded steel case with a sunray dial, applied baton markers and a fine minute track, on a stitched leather strap.",
  },
}

const LINE_LABEL: Record<string, string> = Object.fromEntries(WATCH_LINES.map((line) => [line.id, line.label]))

/** Photo numbers (1-based) to show: the chosen ones first, then the others in order. */
function pickPhotos(count: number, photos?: number[]) {
  const all = Array.from({ length: count }, (_, i) => i + 1)
  const chosen = (photos ?? []).filter((n, i, list) => n >= 1 && n <= count && list.indexOf(n) === i)
  return [...chosen, ...all.filter((n) => !chosen.includes(n))].slice(0, PHOTOS_PER_WATCH)
}

/** Copy for models added without a story in `watch-stories.ts`. */
function defaultStory(name: string, copy: WatchCopy): WatchStory {
  return {
    headline: copy.tagline,
    intro: `The ${name}, from Marz.`,
    story: copy.description,
    craft: {
      heading: "Find your colour",
      text: `The ${name} comes in several colours. Compare the dials and finishes, then pick the one that suits you.`,
    },
    spec: copy.tagline,
  }
}

function lineFor(slug: string): WatchLine {
  if (slug.startsWith("resident")) return "resident"
  if (slug.startsWith("kd-dadz")) return "kd-dadz"
  return "marz"
}

/** Built-in models featured until the admin changes it. */
export const DEFAULT_FEATURED = ["marz-onyx", "marz-jubilee", "resident-elite", "kd-dadz-prime"]

const manifest = new Map(collection.map((model) => [model.slug, model]))
const slugs = [...Object.keys(COPY), ...collection.map((model) => model.slug).filter((slug) => !(slug in COPY))]

export const WATCH_COLLECTIONS: Watch[] = slugs.flatMap((slug) => {
  const model = manifest.get(slug)
  if (!model?.images.length) return []
  const copy = COPY[slug] ?? {
    name: model.name,
    line: lineFor(slug),
    tagline: `The ${model.name}`,
    description: `Discover the ${model.name} from Marz.`,
  }
  const numbers = pickPhotos(model.images.length, copy.photos)
  const images = numbers.map((n) => model.images[n - 1])
  const colours = numbers.map((n) => COLOURS[slug]?.[n - 1] ?? `Colour ${n}`)
  const story = STORIES[slug] ?? defaultStory(copy.name, copy)
  const featured = DEFAULT_FEATURED.includes(slug)
  return [{ ...copy, slug, kicker: LINE_LABEL[copy.line], image: images[0], images, colours, story, featured }]
})

const bySlug = new Map(WATCH_COLLECTIONS.map((w) => [w.slug, w]))

export function getWatch(slug: string) {
  return bySlug.get(slug)
}

export function watchesInLine(line: WatchLine) {
  return WATCH_COLLECTIONS.filter((w) => w.line === line)
}

export function watchPath(slug: string) {
  return `/watches/${slug}`
}

/** Wishlist id for one style of a model: `marz-onyx:3` (style numbers start at 1). */
export function styleId(slug: string, style: number) {
  return `${slug}:${style}`
}

/** Resolve a wishlist id back to its watch, style number and photo. */
export function getStyle(id: string) {
  const [slug, raw] = id.split(":")
  const watch = getWatch(slug ?? "")
  if (!watch) return null
  const style = Math.min(Math.max(Number(raw) || 1, 1), watch.images.length)
  return { id: styleId(watch.slug, style), watch, style, image: watch.images[style - 1] }
}
