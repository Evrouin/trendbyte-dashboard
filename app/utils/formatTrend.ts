import { formatGrowth } from './formatGrowth'

const NA = 'n/a'

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** Emergence score (0-100) as a whole number. */
export const formatScore = (n: number | null | undefined): string =>
  isNum(n) ? String(Math.round(n)) : NA

/** A count with thousands separators, for example `12,430`. */
export const formatCount = (n: number | null | undefined): string =>
  isNum(n) ? Math.round(n).toLocaleString('en-US') : NA

/**
 * Week-over-week growth with its sign, for example `+12.3%`, `-4.1%` or `999%+`.
 * The backend clamps growth at 999, so the clamp reads "at least" and carries no extra sign.
 */
export const formatGrowthSigned = (n: number | null | undefined): string => {
  if (!isNum(n)) return NA
  const text = formatGrowth(n)
  if (text === '0%' || text.startsWith('-') || text.endsWith('+')) return text
  return `+${text}`
}

/** A signed change with an optional unit, for example `+3 points`. */
export const formatDelta = (n: number | null | undefined, unit = ''): string => {
  if (!isNum(n)) return NA
  const rounded = Number(n.toFixed(1))
  const sign = rounded > 0 ? '+' : ''
  return `${sign}${rounded}${unit ? ` ${unit}` : ''}`
}

const toDate = (iso: string | null | undefined): Date | null => {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
}

/** `Mar 5`, in UTC. */
export const formatMonthDay = (iso: string | null | undefined): string => {
  const d = toDate(iso)
  return d ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : NA
}

/** `Mar 5, 2026`, in UTC. Date-only strings are read as UTC dates. */
export const formatDateUTC = (iso: string | null | undefined): string => {
  const d = toDate(iso)
  return d
    ? d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      })
    : NA
}
