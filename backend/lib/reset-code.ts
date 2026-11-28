import { createHash } from "node:crypto"

/** Reset codes are stored only as this hash. */
export const hashCode = (code: string) => createHash("sha256").update(`marz-reset:${code}`).digest("hex")
