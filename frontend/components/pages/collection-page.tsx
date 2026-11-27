import { CollectionGrid } from "@/components/watches/collection-grid"
import { WATCH_COLLECTIONS } from "@/lib/watches"

/** Every Marz model in one even grid, with tabs for the Marz, Resident and KD-Dadz lines. */
export function CollectionPage() {
  return (
    <main id="main" className="full-grid bg-white px-[var(--outer-margin)] py-[clamp(3rem,8vw,5rem)]">
      <div className="col-[main]">
        <hgroup className="mb-[clamp(2rem,5vw,3.5rem)] text-center">
          <p className="surtitle70 mb-3 text-kicker uppercase">Marz watches</p>
          <h1 className="headline70 mb-4">The Marz collection</h1>
          <p className="body40 mx-auto max-w-xl text-dark-grey m:text-lg">
            {WATCH_COLLECTIONS.length} models across the Marz, Resident and KD-Dadz lines. Swipe through the
            photos, save your favourites, and order on WhatsApp in one tap.
          </p>
        </hgroup>
        <CollectionGrid />
      </div>
    </main>
  )
}
