export const NOT_AVAILABLE = 'n/a'

const isNum = (v: number | null | undefined): v is number =>
  typeof v === 'number' && Number.isFinite(v)

/** Formats a 0-1 ratio as a percentage, for example `0.25` becomes `25%`. Missing values give `n/a`. */
export const formatRatio = (value: number | null | undefined, digits = 0): string =>
  isNum(value) ? `${Number((value * 100).toFixed(digits))}%` : NOT_AVAILABLE

/** Formats a lift multiple, for example `2.5x`. Missing values give `n/a`. */
export const formatLift = (value: number | null | undefined): string =>
  isNum(value) ? `${Number(value.toFixed(2))}x` : NOT_AVAILABLE

/** Counts next to a percentage: `3 of 12 resolved, 25%`. The percentage is computed from the counts when precision is null. */
export const formatHitCounts = (
  hits: number,
  resolved: number,
  precision: number | null | undefined,
): string => {
  const pct = formatRatio(precision ?? (resolved > 0 ? hits / resolved : null))
  return `${hits} of ${resolved} resolved, ${pct}`
}

/** Below this many resolved predictions a percentage is provisional. */
export const SMALL_SAMPLE = 30

/** Recent predictions shown before "Show all". */
export const RECENT_LIMIT = 10

export const isSmallSample = (resolved: number): boolean => resolved < SMALL_SAMPLE

type Week = { week: string; resolved: number; hits: number; precision: number | null }

/** Weeks that have a precision. Weeks without one are left out, since 0 would read as "every prediction missed". */
export const weeklyChartPoints = <T extends { precision: number | null }>(weekly: T[]): T[] =>
  weekly.filter((w) => isNum(w.precision))

/** Weekly points as chart labels and percent values. */
export const weeklyChartSeries = (
  weekly: { week: string; precision: number | null }[],
): { labels: string[]; values: number[] } => {
  const points = weeklyChartPoints(weekly)
  return {
    labels: points.map((w) => w.week),
    values: points.map((w) => Number(((w.precision as number) * 100).toFixed(1))),
  }
}

/** Text for one weekly row. */
export const formatWeek = (w: { week: string; resolved: number; hits: number }): string =>
  `${w.week}: ${w.hits} of ${w.resolved} hit`

/** Short summary of the plotted weeks, used as the chart's aria-label. */
export const chartSummary = (title: string, weekly: Week[], baseRate: number | null): string => {
  const points = weeklyChartPoints(weekly)
  const parts = points.map((w) => `${w.week} ${formatRatio(w.precision)}`)
  const base = isNum(baseRate) ? `. Base rate ${formatRatio(baseRate)}` : ''
  return `${title}: ${parts.length ? parts.join(', ') : 'no weeks with a precision'}${base}`
}

/** Formats a timestamp or YYYY-MM-DD date, for example `Dec 21, 2026`. Invalid values give `n/a`. */
export const formatDate = (value: string | null | undefined): string => {
  if (!value) return NOT_AVAILABLE
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return NOT_AVAILABLE
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

export type OutcomeKind = 'hit' | 'miss' | 'pending' | 'unknown'

/** Icon kind and label for an API outcome. Unknown values show the raw string. */
export const outcomeInfo = (outcome: string): { kind: OutcomeKind; label: string } => {
  if (outcome === 'trended') return { kind: 'hit', label: 'Trended' }
  if (outcome === 'not_trended') return { kind: 'miss', label: 'Did not trend' }
  if (outcome === 'pending') return { kind: 'pending', label: 'Pending' }
  return { kind: 'unknown', label: String(outcome) }
}
