import type { TrendDetail } from '../types'
import type { DetailEntry, DetailStatus } from '../composables/useTrendDetails'
import { alignSeries, type ChartSeriesInput } from './chartAlign'

export const MAX_COMPARED = 5
export const RANGES = ['30', '90', 'all'] as const
export type CompareRange = (typeof RANGES)[number]
export const VIEWS = ['score', 'index'] as const
export type CompareView = (typeof VIEWS)[number]

const dayOf = (iso: string) => iso.slice(0, 10)
const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Series built from a detail response, with ISO dates so they can be aligned by day. */
export function toSeries(name: string, detail: TrendDetail | null): ChartSeriesInput | null {
  const history = detail?.history ?? []
  if (!history.length) return null
  return {
    name,
    labels: history.map((h) => h.calculated_at),
    dates: history.map((h) => h.calculated_at),
    values: history.map((h) => Math.round(h.score)),
  }
}

/** Keeps the points within the last N days, counted back from the newest point of any series. */
export function cutRange(series: ChartSeriesInput[], range: CompareRange): ChartSeriesInput[] {
  if (range === 'all') return series
  const days = Number(range)
  const newest = series
    .flatMap((s) => s.dates ?? [])
    .map(dayOf)
    .sort()
    .at(-1)
  if (!newest) return series
  const from = addDays(newest, -(days - 1))
  return series.map((s) => {
    const keep = (s.dates ?? []).map((d, i) => ({ d: dayOf(d), i })).filter((x) => x.d >= from)
    return {
      ...s,
      dates: keep.map((x) => s.dates![x.i]!),
      labels: keep.map((x) => s.labels[x.i] ?? s.dates![x.i]!),
      values: keep.map((x) => s.values[x.i]!),
    }
  })
}

/**
 * Rescales every series to 100 at the first day all series have a value, so shapes can be
 * compared. Without a shared day, each series starts at 100 on its own first value.
 */
export function indexSeries(series: ChartSeriesInput[]): ChartSeriesInput[] {
  const dayMaps = series.map(
    (s) => new Map((s.dates ?? []).map((d, i) => [dayOf(d), s.values[i]!] as const)),
  )
  const common = [...(dayMaps[0]?.keys() ?? [])]
    .filter((d) => dayMaps.every((m) => (m.get(d) ?? 0) > 0))
    .sort()[0]
  return series.map((s, i) => {
    const own = s.values.find((v) => v > 0)
    const base = common ? dayMaps[i]!.get(common)! : own
    if (!base) return { ...s, values: s.values.map(() => 0) }
    return { ...s, values: s.values.map((v) => Number(((v / base) * 100).toFixed(1))) }
  })
}

export interface CompareRow extends Record<string, unknown> {
  name: string
  status: DetailStatus
  score: number | null
  /** Score change across the range, in points. */
  change: number | null
  growth: number | null
  mentions: number | null
  sources: number | null
  phase: string | null
}

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)

export function buildCompareRows(
  names: string[],
  entries: Record<string, DetailEntry | undefined>,
  range: CompareRange,
): CompareRow[] {
  return names.map((name) => {
    const e = entries[name]
    const d = e?.data ?? null
    const cut = cutRange(
      [toSeries(name, d) ?? { name, labels: [], values: [], dates: [] }],
      range,
    )[0]!
    const change =
      cut.values.length > 1 ? cut.values[cut.values.length - 1]! - cut.values[0]! : null
    return {
      name,
      status: e?.status ?? 'idle',
      score: num(d?.trend?.score),
      change,
      growth: num(d?.trend?.growth_pct),
      mentions: num(d?.trend?.mentions),
      sources: d?.trend?.sources ? d.trend.sources.length : null,
      phase: d?.lifecycle?.phase ?? null,
    }
  })
}

/** CSV of the plotted series, one row per day. Missing points are empty cells. */
export function compareCsv(series: ChartSeriesInput[]): string {
  const aligned = alignSeries(series)
  const q = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
  const head = ['date', ...aligned.series.map((s) => q(s.name))].join(',')
  const rows = aligned.labels.map((day, i) =>
    [day, ...aligned.series.map((s) => (s.data[i] === null ? '' : String(s.data[i])))].join(','),
  )
  return [head, ...rows].join('\n')
}

/** Why an add did not happen, or null when it can. Names compare case-insensitively. */
export function addBlockReason(selected: string[], name: string): 'full' | 'duplicate' | null {
  if (selected.some((n) => n.toLowerCase() === name.toLowerCase())) return 'duplicate'
  if (selected.length >= MAX_COMPARED) return 'full'
  return null
}

export const rangeCaption = (range: CompareRange): string =>
  range === 'all' ? 'over the full history' : `over the last ${range} days`

/** True when every series has a value on at least one common day, so indexing shares one base. */
export function hasSharedDay(series: ChartSeriesInput[]): boolean {
  if (series.length < 2) return true
  const sets = series.map((s) => new Set((s.dates ?? []).map(dayOf)))
  return [...sets[0]!].some((d) => sets.every((x) => x.has(d)))
}
