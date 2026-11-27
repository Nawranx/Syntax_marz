"use client"

import Link from "next/link"
import { EmptyState, SavedList } from "@/components/watches/saved-list"
import { useCart } from "@/lib/cart"
import { localPath, ROUTES } from "@/lib/site"
import { getStyle } from "@/lib/watches"

export function CartPage() {
  const { list, remove, clear } = useCart()
  const empty = !list.some((id) => getStyle(id))

  return (
    <main id="main" className="full-grid px-[var(--outer-margin)] py-[clamp(3rem,8vw,5rem)]">
      <div className="col-[main] m:col-[col_2/span_10]">
        <h1 className="headline50 mb-2">Your cart</h1>
        <p className="body40 mb-8 font-light text-dark-grey m:text-lg">
          The Marz watches you selected. Get in touch with us to continue your purchase.
        </p>

        {empty ? (
          <EmptyState>Your cart is empty.</EmptyState>
        ) : (
          <>
            <SavedList
              ids={list}
              onRemove={remove}
              action={() => (
                <Link
                  href={localPath(ROUTES.getInTouch)}
                  className="btn btn-filled btn-dark inline-flex min-h-10 items-center px-5 text-sm"
                >
                  Get in touch
                </Link>
              )}
            />
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={localPath(ROUTES.getInTouch)}
                className="btn btn-filled btn-dark inline-flex min-h-11 items-center px-6 text-sm"
              >
                Contact us
              </Link>
              <button
                type="button"
                className="btn inline-flex min-h-11 items-center px-4 text-sm text-dark-grey underline-offset-4 hover:underline"
                onClick={() => clear()}
              >
                Clear cart
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  )
}
