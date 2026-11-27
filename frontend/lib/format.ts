/** Date and time for the admin: "27 Nov 2026, 7:30 pm". */
export function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-SG", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })
}
