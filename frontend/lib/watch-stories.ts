/**
 * Product page copy and colour names, per model. Each section of the watch page reads from here:
 * cover title and introduction, the craft section and the model card.
 *
 * `colours` names the photos of `public/images/watches/<slug>/` in order (1.webp, 2.webp, …): every photo
 * is one colour of the model. Only the first `PHOTOS_PER_WATCH` are shown.
 */

export type WatchStory = {
  /** Large title under the cover photo. */
  headline: string
  /** Opening line, set in bold next to the title. */
  intro: string
  /** Paragraph following the opening line. */
  story: string
  /** White section with the photo rising from below. */
  craft: { heading: string; text: string }
  /** One-line summary on the model card, under the name. */
  spec: string
}

export const STORIES: Record<string, WatchStory> = {
  "marz-onyx": {
    headline: "Bold by design",
    intro: "Polished steel, framed in black. A watch that makes its point at a glance.",
    story:
      "The Marz Onyx pairs a bold round case with a black inner bezel ring that draws the eye straight to the sunray dial. Slim baton markers keep the reading clean, a date window sits at six o’clock, and a three-link steel bracelet carries it all with ease.",
    craft: {
      heading: "Built around the details",
      text: "A black ring frames the dial, baton markers line up with the minute track and the date sits neatly at six o’clock. Every element is placed so the time reads in a second.",
    },
    spec: "Steel case, black inner bezel, sunray dial, three-link bracelet",
  },
  "marz-jubilee": {
    headline: "A classic, finely fluted",
    intro: "A fluted bezel and a five-link bracelet: the signature of a watch made to be worn every day.",
    story:
      "The Marz Jubilee frames a sunray dial with a finely fluted steel bezel. Luminous markers and a minute track keep it easy to read in any light, a date sits at three o’clock, and the five-link bracelet moves softly on the wrist. Japanese quartz movement, water resistant.",
    craft: {
      heading: "Precision you can see",
      text: "Luminous markers, a printed minute track and a date at three o’clock: the Marz Jubilee is as practical as it is elegant, powered by a reliable Japanese quartz movement.",
    },
    spec: "Fluted steel bezel, sunray dial, date, five-link bracelet, Japanese quartz",
  },
  "marz-orient": {
    headline: "Texture in motion",
    intro: "A striped dial and sculpted steel: a sporting watch with a sense of craft.",
    story:
      "The Marz Orient is defined by its horizontally striped dial, which plays with the light as you move. Faceted luminous markers, a minute track and a date window sit inside a sculpted steel case, on a solid link bracelet made for every day.",
    craft: {
      heading: "Sculpted, not simply shaped",
      text: "Faceted markers catch the light, the case is shaped with crisp edges, and the solid link bracelet gives the Marz Orient a confident, sporting feel on the wrist.",
    },
    spec: "Sculpted steel case, striped dial, luminous markers, date, solid link bracelet",
  },
  "resident-classic": {
    headline: "Integrated elegance",
    intro: "A case that flows into its bracelet, and a dial with a texture of its own.",
    story:
      "The Resident Classic is shaped as one: a tonneau-shaped case that flows seamlessly into an integrated link bracelet. Its grid-textured dial carries applied baton markers and a fine minute track, for a watch that feels both modern and timeless.",
    craft: {
      heading: "A dial with depth",
      text: "The fine grid texture gives the dial depth and catches the light softly, while applied baton markers stand out in relief. In navy, white, gold or burgundy, it always looks considered.",
    },
    spec: "Tonneau case, integrated link bracelet, grid-textured dial, applied markers",
  },
  "resident-elite": {
    headline: "Quiet refinement",
    intro: "Slim, polished and timeless: a watch that never needs to raise its voice.",
    story:
      "The Resident Elite keeps things pure. A slim round case sits on a fine multi-link bracelet, and the sunray dial is marked by long baton indices and elegant dauphine hands. Powered by a quartz movement, it is made for days that call for understatement.",
    craft: {
      heading: "Long lines, clear reading",
      text: "Long baton markers and dauphine hands stretch across the sunray dial for a clear, elegant reading. Choose steel with silver, blue or black, or a softer rose two-tone.",
    },
    spec: "Slim round case, sunray dial, dauphine hands, multi-link bracelet, quartz",
  },
  "resident-prime": {
    headline: "Roman heritage, modern finish",
    intro: "A wide polished bezel, Roman numerals and two-tone steel: classic codes, worn today.",
    story:
      "The Resident Prime surrounds a textured dial with a wide polished bezel. Round luminous markers and a Roman-numeral chapter ring give it a classic character, completed by an integrated two-tone bracelet.",
    craft: {
      heading: "Two eras on one dial",
      text: "Roman numerals on the chapter ring nod to tradition, while round luminous markers keep the reading modern and clear. The two-tone bracelet ties both together.",
    },
    spec: "Wide polished bezel, textured dial, Roman-numeral chapter ring, two-tone bracelet",
  },
  "resident-radiant": {
    headline: "Open to the light",
    intro: "A fine bezel and a generous dial: a watch designed to shine.",
    story:
      "The Resident Radiant gives the dial all the space. A thin bezel opens onto a large sunray dial with polished baton markers, set on a supple two-tone bracelet. Quartz movement.",
    craft: {
      heading: "Supple on the wrist",
      text: "The two-tone bracelet is made to follow the wrist closely, so the Resident Radiant stays comfortable from morning to evening.",
    },
    spec: "Thin bezel, large sunray dial, polished markers, two-tone bracelet, quartz",
  },
  "resident-halo": {
    headline: "A ring of light",
    intro: "A delicate case with an inner chapter ring that frames the dial like a halo.",
    story:
      "The Resident Halo is a study in delicacy. A softly rounded case holds a sunray dial, an inner chapter ring and slim markers, finished on a rounded link bracelet. Quartz movement.",
    craft: {
      heading: "Soft curves, fine details",
      text: "Slim markers, rounded links and a delicate case make the Resident Halo a graceful companion, in rose, green, gold or white.",
    },
    spec: "Delicate round case, sunray dial, inner chapter ring, rounded link bracelet, quartz",
  },
  "resident-grace": {
    headline: "Small watch, bright details",
    intro: "A petite case and a stone-set hour track: elegance in a delicate size.",
    story:
      "The Resident Grace sets a stone-set hour track on a soft-toned dial, inside a petite round case. A two-tone link bracelet completes a watch made to be worn like a piece of jewellery. Quartz movement.",
    craft: {
      heading: "Made to be worn like jewellery",
      text: "The petite case and fine bracelet sit lightly on the wrist, and pair as easily with a bracelet stack as they do on their own.",
    },
    spec: "Petite round case, stone-set hour track, two-tone link bracelet, quartz",
  },
  "resident-icon": {
    headline: "A shape with presence",
    intro: "A cushion case, a sunray dial and a bracelet that holds its own.",
    story:
      "The Resident Icon steps away from the round watch. Its rounded square case frames a sunray dial with polished baton markers, on a two-tone multi-link bracelet. Quartz movement.",
    craft: {
      heading: "Polished at every turn",
      text: "Polished baton markers reflect the sunray dial, and the multi-link bracelet adds texture and shine. Teal, black, silver, champagne or gold: each colour has its own mood.",
    },
    spec: "Cushion case, sunray dial, polished markers, two-tone multi-link bracelet, quartz",
  },
  "resident-charm": {
    headline: "Soft lines, lasting charm",
    intro: "An elongated oval case that brings a vintage grace to every day.",
    story:
      "The Resident Charm draws its personality from an elongated oval case. Inside, a sunray dial with slim baton markers keeps things simple, while a polished five-link bracelet adds shine.",
    craft: {
      heading: "Simple, by choice",
      text: "Slim markers and a clean sunray dial let the shape speak for itself, finished on a polished five-link bracelet in gold-tone or two-tone.",
    },
    spec: "Oval case, sunray dial, slim markers, polished five-link bracelet",
  },
  "resident-edge": {
    headline: "Sharp lines, rich colour",
    intro: "A faceted rectangular case and a jewelled dial, for a watch with an edge.",
    story:
      "The Resident Edge is cut with precision: a faceted rectangular case holds a sunray dial with stone accents at twelve and six o’clock and polished stud markers, on a ridged link bracelet.",
    craft: {
      heading: "Jewelled at twelve and six",
      text: "Stone accents mark twelve and six o’clock, while polished studs mark the hours in between. Red, champagne, gold or navy: the dial sets the tone.",
    },
    spec: "Faceted rectangular case, sunray dial, stone accents, ridged link bracelet",
  },
  "resident-lbg-gold": {
    headline: "Warm gold, classic leather",
    intro: "A polished gold-tone case on leather: the dress watch, done simply.",
    story:
      "The Resident LBG Gold sets a sunray dial with a dotted minute track and slim markers in a polished gold-tone case, on a leather strap. Quartz movement.",
    craft: {
      heading: "Dotted with precision",
      text: "A dotted minute track circles the dial, slim markers mark the hours, and the polished case catches the light at every turn.",
    },
    spec: "Polished gold-tone case, sunray dial, dotted minute track, leather strap, quartz",
  },
  "resident-lbg-silver": {
    headline: "Steel and leather, simply done",
    intro: "A polished steel case on leather, with contrasting hands for a clear reading.",
    story:
      "The Resident LBG Silver brings together a polished steel case, faceted markers and a dotted minute track, with contrasting hands that stand out on the dial. A leather strap keeps it light and comfortable. Quartz movement.",
    craft: {
      heading: "Faceted and polished",
      text: "Faceted markers catch the light, the polished steel case frames the dial, and the leather strap softens the whole.",
    },
    spec: "Polished steel case, faceted markers, dotted minute track, leather strap, quartz",
  },
  "kd-dadz-onyx": {
    headline: "Everyday sharp",
    intro: "A black ring and a sharp date: a clean, modern watch for every day.",
    story:
      "The KD-Dadz Onyx sets a black inner bezel ring around a sunray dial with baton markers and a date window, in a polished steel case on a three-link bracelet.",
    craft: {
      heading: "Made for every day",
      text: "Baton markers, a clear date window and a sturdy three-link bracelet make the KD-Dadz Onyx an easy choice from Monday to Sunday.",
    },
    spec: "Polished steel case, black inner bezel, sunray dial, date, three-link bracelet",
  },
  "kd-dadz-prime": {
    headline: "Clean and classic",
    intro: "A rounded case on stitched leather: a modern classic that goes with everything.",
    story:
      "The KD-Dadz Prime keeps to the essentials: a rounded steel case, a sunray dial with applied baton markers and a fine minute track, on a stitched leather strap.",
    craft: {
      heading: "Nothing more than needed",
      text: "Applied markers and a fine minute track give the dial a clean, balanced look, whether you choose it in brown, white, cream or black.",
    },
    spec: "Rounded steel case, sunray dial, applied markers, stitched leather strap",
  },
}

/** Colour of each photo, in file order. */
export const COLOURS: Record<string, string[]> = {
  "marz-onyx": ["Silver dial, steel", "White dial, steel", "Black dial, steel", "Gold dial, two-tone", "Blue dial, steel", "White dial, two-tone"],
  "marz-jubilee": ["Silver dial, steel", "Black dial, steel", "Blue dial, steel", "Gold dial, gold-tone", "Turquoise dial, steel", "Black dial, two-tone"],
  "marz-orient": ["Black dial, steel", "White dial, steel", "Grey dial, steel", "Blue dial, steel", "Black dial, two-tone", "Silver dial, two-tone"],
  "resident-classic": ["Navy dial, gold-tone", "Blue dial, gold-tone", "White dial, gold-tone", "Gold dial, gold-tone", "Navy dial, two-tone", "Burgundy dial, two-tone"],
  "resident-elite": ["Silver dial, steel", "Blue dial, steel", "Black dial, steel", "Charcoal dial, steel", "White dial, rose two-tone", "Rose dial, rose two-tone"],
  "resident-prime": ["Black dial, two-tone", "Gold dial, two-tone", "White dial, two-tone", "Gold dial, gold-tone", "White dial, gold-tone", "Black dial, gold-tone"],
  "resident-radiant": ["Black dial, two-tone", "Champagne dial, two-tone", "Gold dial, two-tone", "Green dial, two-tone", "Gold dial, gold-tone", "Ivory dial, gold-tone"],
  "resident-halo": ["Rose dial, steel", "Green dial, gold-tone", "Gold dial, two-tone", "Green dial, steel", "Gold dial, gold-tone", "White dial, two-tone"],
  "resident-grace": ["Blush dial, two-tone", "Black dial, gold-tone", "Gold dial, gold-tone", "Ivory dial, gold-tone", "Black dial, two-tone", "White dial, two-tone"],
  "resident-icon": ["Teal dial, two-tone", "Black dial, two-tone", "Silver dial, two-tone", "Champagne dial, two-tone", "Ivory dial, gold-tone", "Gold dial, gold-tone"],
  "resident-charm": ["Ivory dial, gold-tone", "Champagne dial, gold-tone", "Gold dial, two-tone", "White dial, two-tone"],
  "resident-edge": ["Red dial, gold-tone", "Champagne dial, gold-tone", "Gold dial, gold-tone", "Navy dial, gold-tone"],
  "resident-lbg-gold": ["Green dial, black leather", "Navy dial, black leather", "Silver dial, black leather", "Gold dial, brown leather", "Champagne dial, brown leather", "Gold dial, tan leather"],
  "resident-lbg-silver": ["White dial, black leather", "Navy dial, black leather", "Silver dial, tan leather", "Silver dial, black leather", "Black dial, black leather"],
  "kd-dadz-onyx": ["Black dial, steel", "Silver dial, two-tone", "Gold dial, gold-tone", "White dial, steel", "Black dial, gold-tone", "Champagne dial, two-tone"],
  "kd-dadz-prime": ["Brown dial, black leather", "White dial, black leather", "Cream dial, black leather", "Cream dial, brown leather", "Black dial, brown leather", "Ivory dial, brown leather"],
}
