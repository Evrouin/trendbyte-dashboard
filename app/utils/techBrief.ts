import type { TrendDetail } from '../types'
import { formatDateUTC, formatMonthDay } from './formatTrend'

/** Levenshtein distance, capped so long strings stay cheap. */
const distance = (a: string, b: string, cap = 3): number => {
  if (Math.abs(a.length - b.length) > cap) return cap + 1
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]!
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j]!
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = tmp
    }
  }
  return row[b.length]!
}

const norm = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[\s._-]+/g, '')

/**
 * Suggestions for a name that was not found: names that start with it, contain it, or are
 * within two edits of it. Closest first, at most `max`.
 */
export function didYouMean(query: string, names: string[], max = 3): string[] {
  const q = norm(query)
  if (q.length < 2) return []
  const scored: { name: string; score: number }[] = []
  for (const name of names) {
    const n = norm(name)
    if (name.trim().toLowerCase() === query.trim().toLowerCase()) continue
    let score: number | null = null
    if (n === q) score = -1
    else if (n.startsWith(q) || q.startsWith(n)) score = 0
    else if (n.includes(q) || q.includes(n)) score = 1
    else if (q.length >= 3) {
      const d = distance(q, n)
      if (d <= 2) score = 1 + d
    }
    if (score !== null) scored.push({ name, score })
  }
  return scored
    .sort(
      (a, b) => a.score - b.score || a.name.length - b.name.length || a.name.localeCompare(b.name),
    )
    .slice(0, max)
    .map((s) => s.name)
}

type History = TrendDetail['history']

/** Axis labels for a history. The year is added when the series spans more than one year. */
export function historyLabels(history: History): string[] {
  const years = new Set(history.map((h) => new Date(h.calculated_at).getUTCFullYear()))
  return history.map((h) =>
    years.size > 1 ? formatDateUTC(h.calculated_at) : formatMonthDay(h.calculated_at),
  )
}

/** `Mar 1, 2026 to Mar 28, 2026`, or an empty string without history. */
export function historyRange(history: History): string {
  if (!history.length) return ''
  const first = history[0]!.calculated_at
  const last = history[history.length - 1]!.calculated_at
  return `${formatDateUTC(first)} to ${formatDateUTC(last)}`
}

/** Posts from GitHub carry stars. Everything else carries points. */
export const postPointsLabel = (source: string): string =>
  source.toLowerCase().includes('github') ? 'stars' : 'points'
