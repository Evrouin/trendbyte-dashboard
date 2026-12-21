import type { Trend } from '../types'
import { sortRows, type SortDir } from './sortRows'

export const WINDOWS = ['7', '14', '30'] as const
export const SORT_KEYS = ['score', 'growth_pct', 'mentions', 'name'] as const
export type SortKey = (typeof SORT_KEYS)[number]
export const PAGE_SIZE = 30
export const MAX_LIMIT = 100

export interface TrendRow extends Record<string, unknown> {
  rank: number
  name: string
  score: number
  growth_pct: number
  mentions: number
  sources: string[]
}

/** Rank by score among the technologies given: 1 is the highest score. Ties keep API order. */
export function rankByScore(trends: Trend[]): Record<string, number> {
  const ranks: Record<string, number> = {}
  sortRows(trends as unknown as Record<string, unknown>[], 'score', 'desc').forEach((t, i) => {
    ranks[t.name as string] = i + 1
  })
  return ranks
}

/** Filters by name, then sorts. The rank always follows the score order of the full list. */
export function buildTrendRows(
  trends: Trend[],
  query: string,
  sort: SortKey,
  dir: SortDir,
): TrendRow[] {
  const ranks = rankByScore(trends)
  const q = query.trim().toLowerCase()
  const rows: TrendRow[] = trends
    .filter((t) => !q || t.name.toLowerCase().includes(q))
    .map((t) => ({
      rank: ranks[t.name]!,
      name: t.name,
      score: t.score,
      growth_pct: t.growth_pct,
      mentions: t.mentions,
      sources: t.sources ?? [],
    }))
  return sortRows(rows, sort, dir)
}

/** True when another page of results may exist. */
export const canShowMore = (loaded: number, limit: number): boolean =>
  loaded >= limit && limit < MAX_LIMIT

export const nextLimit = (limit: number): number => Math.min(limit + PAGE_SIZE, MAX_LIMIT)

const csvCell = (v: unknown) => {
  const s = Array.isArray(v) ? v.join('; ') : String(v ?? '')
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** CSV of the rows as shown. */
export function trendsCsv(rows: TrendRow[]): string {
  const head = 'rank,name,score,growth_pct,mentions,sources'
  const lines = rows.map((r) =>
    [r.rank, r.name, Math.round(r.score), r.growth_pct, r.mentions, r.sources]
      .map(csvCell)
      .join(','),
  )
  return [head, ...lines].join('\n')
}

/**
 * Count line under the table. "of N" is only used while more can still be loaded, because the
 * total counts every tracked technology and the list only holds those with a score in the window.
 */
export function showingText(
  shown: number,
  loaded: number,
  total: number | null,
  more: boolean,
  days: string | number,
): string {
  const noun = (n: number) => (n === 1 ? 'technology' : 'technologies')
  if (shown !== loaded) return `Showing ${shown} of ${loaded} loaded ${noun(loaded)}`
  if (more && total && total > loaded) return `Showing ${loaded} of ${total} ${noun(total)}`
  return `Showing ${loaded} ${noun(loaded)} with a score in the last ${days} days`
}
