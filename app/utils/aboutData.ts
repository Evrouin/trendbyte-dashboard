import type { MethodologyResponse } from '~/types'

export const ABOUT_NOT_AVAILABLE = 'n/a'

/** Formats a metric for display. Missing or non-finite values become "n/a". */
export function formatMetric(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return ABOUT_NOT_AVAILABLE
  return String(Math.round(value * 1000) / 1000)
}

/** Turns an API key like `recent_days` into "recent days". */
export function humanizeKey(key: string): string {
  return key.replace(/_/g, ' ')
}

/** Formats a timestamp or YYYY-MM-DD date as a local date. Missing or invalid values become "n/a". */
export function formatAboutDate(value: string | null | undefined): string {
  if (!value) return ABOUT_NOT_AVAILABLE
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ABOUT_NOT_AVAILABLE
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(dateOnly ? { timeZone: 'UTC' } : {}),
  })
}

/** Non-null metrics of a model, as display rows. */
export function modelMetricRows(metrics: Record<string, number | null> | undefined) {
  return Object.entries(metrics ?? {})
    .filter(([, v]) => v !== null && v !== undefined)
    .map(([key, v]) => ({ key, label: humanizeKey(key), value: formatMetric(v) }))
}

export const BASELINE_METRICS = ['pr_auc', 'precision_at_10', 'roc_auc', 'prevalence'] as const

/** Baseline rows with a fixed column set; null metrics render "n/a". */
export function baselineRows(
  baselines: MethodologyResponse['predictions']['baselines'] | undefined,
) {
  return Object.entries(baselines ?? {}).map(([name, values]) => ({
    name,
    cells: BASELINE_METRICS.map((m) => ({ key: m, value: formatMetric(values?.[m]) })),
  }))
}

export function constantRows(constants: Record<string, number> | undefined) {
  return Object.entries(constants ?? {}).map(([key, v]) => ({
    key,
    label: humanizeKey(key).replace(/^./, (c) => c.toUpperCase()),
    value: formatMetric(v),
  }))
}

type Model = MethodologyResponse['predictions']['models'][number]
type Baselines = MethodologyResponse['predictions']['baselines']

/** Metrics where a higher value is better. Prevalence is a base rate, not a score, so it is never ranked. */
const RANKED_METRICS: readonly string[] = ['pr_auc', 'precision_at_10', 'roc_auc']

/**
 * Splits models into benchmark models (any metric key shared with the baselines)
 * and supporting classifiers (everything else).
 */
export function groupModels(models: Model[] | undefined) {
  const benchmark: Model[] = []
  const supporting: Model[] = []
  for (const m of models ?? []) {
    const hasBaselineKey = Object.keys(m.metrics ?? {}).some((k) =>
      (BASELINE_METRICS as readonly string[]).includes(k),
    )
    ;(hasBaselineKey ? benchmark : supporting).push(m)
  }
  return { benchmark, supporting }
}

export interface BenchmarkCell {
  key: string
  value: string
  best: boolean
}

export interface BenchmarkRow {
  id: string
  kind: 'model' | 'baseline'
  name: string
  version: number | null
  cells: BenchmarkCell[]
}

function finite(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v)
}

/** Benchmark models first, then baselines. Marks the best value of each ranked column; ties all count, nulls are ignored. */
export function benchmarkRows(
  models: Model[] | undefined,
  baselines: Baselines | undefined,
): BenchmarkRow[] {
  const raw: {
    id: string
    kind: 'model' | 'baseline'
    name: string
    version: number | null
    values: Record<string, number | null | undefined>
  }[] = [
    ...groupModels(models).benchmark.map((m) => ({
      id: `model-${m.name}-${m.version}`,
      kind: 'model' as const,
      name: m.name,
      version: m.version,
      values: m.metrics ?? {},
    })),
    ...Object.entries(baselines ?? {}).map(([name, values]) => ({
      id: `baseline-${name}`,
      kind: 'baseline' as const,
      name,
      version: null,
      values: (values ?? {}) as Record<string, number | null | undefined>,
    })),
  ]
  const best: Record<string, number | undefined> = {}
  for (const m of RANKED_METRICS) {
    const nums = raw.map((r) => r.values[m]).filter(finite)
    best[m] = nums.length ? Math.max(...nums) : undefined
  }
  return raw.map((r) => ({
    id: r.id,
    kind: r.kind,
    name: r.name,
    version: r.version,
    cells: BASELINE_METRICS.map((key) => {
      const v = r.values[key]
      return {
        key,
        value: formatMetric(v),
        best: finite(v) && best[key] !== undefined && v === best[key],
      }
    }),
  }))
}

type Source = MethodologyResponse['sources'][number]

/** Sources by mentions, highest first. Name breaks ties. Does not mutate the input. */
export function sortSources(sources: Source[] | undefined): Source[] {
  return [...(sources ?? [])].sort(
    (a, b) => (b.mentions_14d ?? 0) - (a.mentions_14d ?? 0) || a.name.localeCompare(b.name),
  )
}

/** Bar width in percent relative to the largest value. Zero or missing max gives 0. */
export function barPercent(value: number | null | undefined, max: number): number {
  if (!finite(value) || !finite(max) || max <= 0 || value <= 0) return 0
  return Math.min(100, (value / max) * 100)
}

/** A source with no mentions or no last-seen date counts as having no data. */
export function sourceHasData(s: Source): boolean {
  return s.mentions_14d > 0 && !!s.last_at
}

/** Review counts with their share of the total. A zero total gives 0% for each. */
export function reviewShares(review: { approved: number; candidate: number; rejected: number }) {
  const counts = [
    { key: 'approved', label: 'Approved', count: review?.approved ?? 0 },
    { key: 'candidate', label: 'Candidate', count: review?.candidate ?? 0 },
    { key: 'rejected', label: 'Rejected', count: review?.rejected ?? 0 },
  ].map((r) => ({ ...r, count: finite(r.count) && r.count > 0 ? r.count : 0 }))
  const total = counts.reduce((sum, r) => sum + r.count, 0)
  return {
    total,
    parts: counts.map((r) => ({ ...r, percent: total > 0 ? (r.count / total) * 100 : 0 })),
  }
}
