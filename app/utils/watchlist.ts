import type { TrendDetail } from '../types'
import type { DetailEntry, DetailStatus } from '../composables/useTrendDetails'
import { formatDateUTC } from './formatTrend'

export interface WatchlistRow extends Record<string, unknown> {
  name: string
  status: DetailStatus
  score: number | null
  /** Score change across the loaded history, in points. */
  change: number | null
  growth: number | null
  mentions: number | null
  phase: string | null
  history: number[]
  updated: string | null
}

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)

/** Last history score minus the first, or null with fewer than two points. */
export function scoreChange(history: number[]): number | null {
  if (history.length < 2) return null
  return history[history.length - 1]! - history[0]!
}

export function buildWatchlistRows(
  names: string[],
  entries: Record<string, DetailEntry | undefined>,
): WatchlistRow[] {
  return names.map((name) => {
    const entry = entries[name]
    const d: TrendDetail | null = entry?.data ?? null
    const history = (d?.history ?? [])
      .map((h) => num(h.score))
      .filter((n): n is number => n !== null)
    return {
      name,
      status: entry?.status ?? 'idle',
      score: num(d?.trend?.score),
      change: scoreChange(history),
      growth: num(d?.trend?.growth_pct),
      mentions: num(d?.trend?.mentions),
      phase: d?.lifecycle?.phase ?? null,
      history,
      updated: d?.trend?.calculated_at ?? null,
    }
  })
}

/** Plain-language description of a sparkline, for screen readers. */
export function sparkLabel(history: number[]): string {
  const change = scoreChange(history)
  if (change === null) return 'Not enough history to show a trend'
  const rounded = Math.round(change)
  const dir = rounded > 0 ? 'up' : rounded < 0 ? 'down' : 'flat'
  const body = dir === 'flat' ? 'flat' : `${dir} ${Math.abs(rounded)} points`
  return `Score ${body} across ${history.length} data points`
}

export interface WatchlistSummary {
  total: number
  loaded: number
  failed: number
  /** Rows that failed and may work on a retry (not-found rows will not). */
  errored: number
  rising: number
  /** Latest `calculated_at` among loaded rows, as an ISO string. */
  updated: string | null
}

export function summarize(rows: WatchlistRow[]): WatchlistSummary {
  const loaded = rows.filter((r) => r.status === 'ok')
  const times = loaded
    .map((r) => r.updated)
    .filter((t): t is string => !!t)
    .sort()
  return {
    total: rows.length,
    loaded: loaded.length,
    failed: rows.filter((r) => r.status === 'error' || r.status === 'notFound').length,
    errored: rows.filter((r) => r.status === 'error').length,
    rising: loaded.filter((r) => r.phase === 'rising').length,
    updated: times.at(-1) ?? null,
  }
}

/** Summary line, for example `6 technologies, 2 rising, updated Mar 5, 2026`. */
export function summaryText(s: WatchlistSummary): string {
  if (!s.total) return 'No technologies yet'
  const parts = [`${s.total} ${s.total === 1 ? 'technology' : 'technologies'}`]
  if (s.loaded) parts.push(`${s.rising} rising`)
  if (s.updated) parts.push(`updated ${formatDateUTC(s.updated)} UTC`)
  return parts.join(', ')
}

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** CSV of the visible rows, in the order given. */
export function watchlistCsv(rows: WatchlistRow[]): string {
  const head = ['name', 'score', 'change_points', 'growth_pct', 'mentions', 'phase']
  const lines = rows.map((r) =>
    [r.name, r.score, r.change, r.growth, r.mentions, r.phase].map(csvCell).join(','),
  )
  return [head.join(','), ...lines].join('\n')
}

/** Names from a `?names=` value: trimmed, deduplicated, capped. */
export function parseImportNames(raw: string | string[] | null | undefined, max = 50): string[] {
  const text = Array.isArray(raw) ? raw[0] : raw
  if (!text) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const part of text.split(',')) {
    const name = part.trim()
    const key = name.toLowerCase()
    if (!name || seen.has(key)) continue
    seen.add(key)
    out.push(name)
    if (out.length >= max) break
  }
  return out
}

/** First names in `all` that match a typed query, used to guide a failed add. */
export function exactName(all: string[], typed: string): string | null {
  const t = typed.trim().toLowerCase()
  return all.find((n) => n.toLowerCase() === t) ?? null
}
