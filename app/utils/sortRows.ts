export type SortDir = 'asc' | 'desc'

const isEmpty = (v: unknown) =>
  v === null || v === undefined || (typeof v === 'number' && Number.isNaN(v))

/** Stable sort. Empty values always go last. Numbers compare as numbers, everything else as text. */
export function sortRows<T extends Record<string, unknown>>(
  rows: readonly T[],
  key: string,
  dir: SortDir,
  getValue: (row: T, key: string) => unknown = (row, k) => row[k],
): T[] {
  const factor = dir === 'asc' ? 1 : -1
  return rows
    .map((row, index) => ({ row, index, value: getValue(row, key) }))
    .sort((a, b) => {
      const ae = isEmpty(a.value)
      const be = isEmpty(b.value)
      if (ae || be) return ae && be ? a.index - b.index : ae ? 1 : -1
      let cmp: number
      if (typeof a.value === 'number' && typeof b.value === 'number') cmp = a.value - b.value
      else cmp = String(a.value).localeCompare(String(b.value), 'en', { sensitivity: 'base' })
      return cmp === 0 ? a.index - b.index : cmp * factor
    })
    .map((x) => x.row)
}
