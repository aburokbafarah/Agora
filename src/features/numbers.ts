// One number format for the whole site: "12%", "18.6%", "$1,268", "1,234".
// At most one decimal, and only when the value has one (12.0 -> "12", 18.6 -> "18.6").

/** 12.0 -> "12", 18.64 -> "18.6", 1234 -> "1,234". */
export function formatNumber(value: number | string) {
  const n = Number(value)
  if (!Number.isFinite(n)) return String(value)
  return Number(n.toFixed(1)).toLocaleString('en-US', { maximumFractionDigits: 1 })
}

/** 12.0 -> "12%", 18.6 -> "18.6%". */
export const formatPercent = (value: number | string) => `${formatNumber(value)}%`

/** A value in its unit: percent -> "12%", dollars -> "$54,000" ("$1,268/month" for monthly), otherwise "1,234". */
export function formatMeasure(value: number | string, unit: string) {
  const n = Number(value)
  if (!Number.isFinite(n)) return String(value)
  if (unit === 'percent') return formatPercent(n)
  if (/dollar|usd/i.test(unit)) return `$${Math.round(n).toLocaleString('en-US')}${/month/i.test(unit) ? '/month' : ''}`
  return formatNumber(n)
}
