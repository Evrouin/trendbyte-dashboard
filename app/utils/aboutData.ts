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
export function baselineRows(baselines: MethodologyResponse['predictions']['baselines'] | undefined) {
  return Object.entries(baselines ?? {}).map(([name, values]) => ({
    name,
    cells: BASELINE_METRICS.map((m) => ({ key: m, value: formatMetric(values?.[m]) })),
  }))
}

export function constantRows(constants: Record<string, number> | undefined) {
  return Object.entries(constants ?? {}).map(([key, v]) => ({
    key,
    label: humanizeKey(key),
    value: formatMetric(v),
  }))
}
