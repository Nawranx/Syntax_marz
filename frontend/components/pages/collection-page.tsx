import { CollectionGrid } from "@/components/watches/collection-grid"
import { getCatalog } from "@/lib/catalog"

/** Every Marz model in one full-width grid, with tabs for the Marz, Resident and KD-Dadz lines. */
export async function CollectionPage() {
  const catalog = await getCatalog()
  return (
    <main id="main" className="full-grid bg-white py-[clamp(3rem,8vw,5rem)]">
      <div className="col-[main]">
        <hgroup className="mb-[clamp(2rem,5vw,3.5rem)] text-center">
          <p className="surtitle70 mb-3 text-kicker uppercase">Marz watches</p>
          <h1 className="headline70 mb-4">The Marz collection</h1>
          <p className="body40 mx-auto max-w-xl text-dark-grey m:text-lg">
            {catalog.watches.length} models across {catalog.collections.length} collections. Swipe through the
            photos, save your favourites, and order on WhatsApp in one tap.
          </p>
        </hgroup>
      </div>
      {/* The grid runs the full width of the screen, with a small edge margin. */}
      <div className="col-[doc] mx-auto w-full max-w-[150rem] px-4 m:px-6 l:px-8">
        <CollectionGrid />
      </div>
    </main>
  )
}
