/** Where the admin dashboard lives (app/Jonh@shop). */
export const ADMIN_PATH = "/Jonh@shop"

export const adminHref = (section = "") => (section ? `${ADMIN_PATH}/${section}` : ADMIN_PATH)
