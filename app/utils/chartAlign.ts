export interface ChartSeriesInput {
  name: string
  labels: string[]
  values: number[]
  /** ISO dates, one per value. When every series has them, series align by date. */
  dates?: string[]
  /** Position of this series in the selection, so its color matches chips and tables. */
  colorIndex?: number
}

export interface AlignedSeries {
  labels: string[]
  series: { name: string; data: (number | null)[] }[]
}

/** The day part of an ISO timestamp, used to align points from different series. */
const dayOf = (iso: string) => iso.slice(0, 10)

/**
 * Aligns series on a shared x axis. With dates, the axis is the sorted union of all dates and
 * missing points are null. Without dates, series are aligned by position on the longest label list.
 */
export function alignSeries(
  input: ChartSeriesInput[],
  formatLabel: (iso: string) => string = (d) => d,
): AlignedSeries {
  if (!input.length) return { labels: [], series: [] }

  if (input.every((s) => s.dates && s.dates.length === s.values.length)) {
    const days = [...new Set(input.flatMap((s) => s.dates!.map(dayOf)))].sort()
    return {
      labels: days.map(formatLabel),
      series: input.map((s) => {
        const byDay = new Map(s.dates!.map((d, i) => [dayOf(d), s.values[i]!]))
        return { name: s.name, data: days.map((d) => byDay.get(d) ?? null) }
      }),
    }
  }

  const longest = input.reduce((a, b) => (b.labels.length > a.labels.length ? b : a))
  return {
    labels: longest.labels,
    series: input.map((s) => ({
      name: s.name,
      data: longest.labels.map((_, i) => s.values[i] ?? null),
    })),
  }
}
