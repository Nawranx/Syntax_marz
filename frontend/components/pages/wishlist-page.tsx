"use client"

import { AddToCart } from "@/components/cart/add-to-cart"
import { EmptyState, SavedList } from "@/components/watches/saved-list"
import { useFavourites } from "@/lib/favourites"
import { useCatalog } from "@/components/providers/catalog"
import { findStyle } from "@/lib/catalog-shared"

export function WishlistPage() {
  const { list, remove, clear } = useFavourites()
  const catalog = useCatalog()
  const empty = !list.some((id) => findStyle(catalog, id))

  return (
    <main id="main" className="full-grid px-[8vw] py-[clamp(3rem,8vw,5rem)]">
      <div className="col-[main] m:col-[col_2/span_10]">
        <h1 className="headline50 mb-2">Your wishlist</h1>
        <p className="body40 mb-8 font-light text-dark-grey m:text-lg">Your favourite Marz watches, saved on this device.</p>

        {empty ? (
          <EmptyState>Your wishlist is empty. Tap the heart on any watch to save it here.</EmptyState>
        ) : (
          <>
            <SavedList
              ids={list}
              onRemove={remove}
              action={(id) => {
                const watch = findStyle(catalog, id)?.watch
                return watch ? <AddToCart watch={watch} colour={findStyle(catalog, id)?.style} variant="secondary" /> : null
              }}
            />
            <div className="mt-8">
              <button
                type="button"
                className="btn inline-flex min-h-11 items-center px-4 text-sm text-dark-grey underline-offset-4 hover:underline"
                onClick={() => clear()}
              >
                Clear wishlist
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  )
}
