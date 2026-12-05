// Display helpers for issue cards.

/** Drops raw area codes in parentheses, e.g. "Housing (18141000100)" -> "Housing". */
export const displayTitle = (title: string) => title.replace(/\s*\((?:geo:[^)]*|\d{5}(?:\d{6})?)\)/g, '').trim()

/** "Nov 30, 2026", read in UTC so the date matches the stored publication day. */
export const publishedDate = (iso: string) => {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}
