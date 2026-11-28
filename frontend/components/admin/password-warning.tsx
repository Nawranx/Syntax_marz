"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ShieldAlert } from "lucide-react"
import { adminHref } from "@/lib/admin-path"
import { AdminModal } from "./admin-modal"

/** Key the sign-in page sets when the password used is weak or leaked (see login-form.tsx). */
const KEY = "marz-password-warning"

/**
 * After signing in with a weak or leaked password: a pop-up asking to change it (Close or OK). It comes back
 * at every sign-in until the password is changed.
 */
export function PasswordWarning() {
  const [warning, setWarning] = useState<{ weak?: boolean; leaked?: boolean } | null>(null)

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(KEY)
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from this browser after signing in
      if (raw) setWarning(JSON.parse(raw))
    } catch {}
  }, [])

  const close = () => {
    try {
      sessionStorage.removeItem(KEY)
    } catch {}
    setWarning(null)
  }

  const leaked = Boolean(warning?.leaked)
  return (
    <AdminModal
      open={warning !== null}
      onOpenChange={(open) => !open && close()}
      size="sm"
      title={leaked ? "Your password was found in a data leak" : "Your password is weak"}
      footer={
        <>
          <button type="button" onClick={close} className="btn btn-filled btn-light text-xs">
            OK
          </button>
          <Link href={adminHref("settings")} onClick={close} className="btn btn-filled btn-dark text-xs">
            Change password
          </Link>
        </>
      }
    >
      <div className="grid gap-3 text-sm text-dark-grey">
        <span className={`grid size-12 place-items-center rounded-full [&_svg]:size-6 ${leaked ? "bg-[#a3242f]/10 text-[#a3242f]" : "bg-[#9a5b12]/10 text-[#9a5b12]"}`}>
          <ShieldAlert strokeWidth={1.75} />
        </span>
        {leaked && <p>This password appears in a known data leak, so people trying to break in may already have it.</p>}
        {warning?.weak && <p>It is easy to guess. Use at least 10 characters mixing capital and small letters, numbers and a symbol.</p>}
        <p>Please change it in Settings. This message shows each time you sign in until you do.</p>
      </div>
    </AdminModal>
  )
}
