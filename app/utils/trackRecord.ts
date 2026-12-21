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

/** Weekly points as chart labels and percent values. Weeks without a precision are left out, since 0 would read as "every prediction missed". */
export const weeklyChartSeries = (
  weekly: { week: string; precision: number | null }[],
): { labels: string[]; values: number[] } => {
  const points = weekly.filter((w) => isNum(w.precision))
  return {
    labels: points.map((w) => w.week),
    values: points.map((w) => Number(((w.precision as number) * 100).toFixed(1))),
  }
}

/** Text for one weekly row, for the chart's text alternative. */
export const formatWeek = (w: { week: string; resolved: number; hits: number }): string =>
  `${w.week}: ${w.hits} of ${w.resolved} hit`
