import { WatchCard } from "@/components/watches/watch-card"
import { WATCH_COLLECTIONS, WATCH_LINES, watchesInLine } from "@/lib/watches"

const LINES = WATCH_LINES.map((line) => ({ ...line, watches: watchesInLine(line.id) })).filter(
  (line) => line.watches.length > 0,
)

/** Every Marz model, grouped by line. */
export function CollectionPage() {
  return (
    <main id="main" className="full-grid bg-white px-[var(--outer-margin)] py-[clamp(3rem,8vw,5rem)]">
      <div className="col-[main]">
        <hgroup className="mb-[clamp(2.5rem,6vw,4rem)] text-center">
          <p className="surtitle70 mb-3 text-kicker uppercase">Marz watches</p>
          <h1 className="headline70 mb-4">The Marz collection</h1>
          <p className="body40 mx-auto max-w-xl font-light text-dark-grey m:text-lg">
            {WATCH_COLLECTIONS.length} models across the Marz, Resident and KD-Dadz lines. Swipe through the
            photos, save your favourites, and order on WhatsApp in one tap.
          </p>
        </hgroup>
        <div className="grid gap-16">
          {LINES.map((line) => (
            <section key={line.id} id={`line-${line.id}`} aria-labelledby={`line-${line.id}-title`} className="scroll-mt-28">
              <div className="mb-6 flex items-baseline justify-between gap-4 border-b border-grey pb-3">
                <h2 id={`line-${line.id}-title`} className="headline40">
                  {line.label}
                </h2>
                <p className="legend100 text-dark-grey">{line.tagline}</p>
              </div>
              <ul className="grid grid-cols-2 gap-3 m:grid-cols-3 m:gap-4 l:grid-cols-4 l:gap-5">
                {line.watches.map((watch) => (
                  <li key={watch.slug} id={`watch-${watch.slug}`} className="scroll-mt-28">
                    <WatchCard watch={watch} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </main>
  )
}
