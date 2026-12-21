import type { StatusResponse } from '~/types'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'} ago`

/** Parses an ISO timestamp or a YYYY-MM-DD day (read as the start of that day, UTC). Returns null if unusable. */
export function parseTimestamp(value: string | null | undefined): number | null {
  if (!value) return null
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value
  const ms = Date.parse(iso)
  return Number.isNaN(ms) ? null : ms
}

/** "3 hours ago". Returns null when the value is missing or not a date. */
export function timeAgo(value: string | null | undefined, now: number = Date.now()): string | null {
  const ms = parseTimestamp(value)
  if (ms === null) return null
  const diff = now - ms
  if (diff < MINUTE) return 'just now'
  if (diff < HOUR) return plural(Math.floor(diff / MINUTE), 'minute')
  if (diff < DAY) return plural(Math.floor(diff / HOUR), 'hour')
  return plural(Math.floor(diff / DAY), 'day')
}

/** The older of the mentions and trends timestamps, so freshness is never overstated. */
export function oldestUpdate(status: StatusResponse | null | undefined): string | null {
  const candidates = [status?.datasets?.mentions?.last_at, status?.datasets?.trends?.last_day]
  let oldest: { value: string; ms: number } | null = null
  for (const value of candidates) {
    const ms = parseTimestamp(value)
    if (value && ms !== null && (!oldest || ms < oldest.ms)) oldest = { value, ms }
  }
  // If one of the two is missing, the other cannot prove the data is fresh.
  if (candidates.some((c) => parseTimestamp(c) === null)) return null
  return oldest?.value ?? null
}

export type BannerState =
  | { kind: 'none' }
  | { kind: 'stale'; message: string }
  | { kind: 'degraded'; message: string; sources: string[] }

export function bannerState(
  status: StatusResponse | null | undefined,
  now: number = Date.now(),
): BannerState {
  if (!status) return { kind: 'none' }
  if (status.overall === 'stale') {
    const ago = timeAgo(oldestUpdate(status), now)
    return {
      kind: 'stale',
      message: ago ? `Data is out of date. Last update ${ago}.` : 'Data is out of date.',
    }
  }
  if (status.overall === 'degraded') {
    const sources = (status.sources ?? []).filter((s) => s.stale).map((s) => s.name)
    const message = sources.length
      ? `Some sources have gone quiet: ${sources.join(', ')}. Numbers may be incomplete.`
      : 'Some sources have gone quiet. Numbers may be incomplete.'
    return { kind: 'degraded', message, sources }
  }
  return { kind: 'none' }
}
