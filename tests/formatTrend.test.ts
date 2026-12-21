import { describe, it, expect } from 'vitest'
import {
  formatScore,
  formatCount,
  formatGrowthSigned,
  formatDelta,
  formatMonthDay,
  formatDateUTC,
} from '../app/utils/formatTrend'
import { sortRows } from '../app/utils/sortRows'

describe('formatTrend', () => {
  it('formats scores as whole numbers', () => {
    expect(formatScore(72.6)).toBe('73')
    expect(formatScore(0)).toBe('0')
    expect(formatScore(null)).toBe('n/a')
    expect(formatScore(NaN)).toBe('n/a')
  })

  it('formats counts with thousands separators', () => {
    expect(formatCount(1500)).toBe('1,500')
    expect(formatCount(0)).toBe('0')
    expect(formatCount(undefined)).toBe('n/a')
  })

  it('signs growth once and marks the clamp', () => {
    expect(formatGrowthSigned(12.34)).toBe('+12.3%')
    expect(formatGrowthSigned(-4.1)).toBe('-4.1%')
    expect(formatGrowthSigned(0)).toBe('0%')
    expect(formatGrowthSigned(999)).toBe('999%+')
    expect(formatGrowthSigned(1500)).toBe('999%+')
    expect(formatGrowthSigned(-999)).toBe('-999%+')
    expect(formatGrowthSigned(null)).toBe('n/a')
  })

  it('formats deltas with an optional unit', () => {
    expect(formatDelta(3, 'points')).toBe('+3 points')
    expect(formatDelta(-2.46, 'points')).toBe('-2.5 points')
    expect(formatDelta(0)).toBe('0')
    expect(formatDelta(null)).toBe('n/a')
  })

  it('formats dates in UTC, including date-only strings', () => {
    expect(formatMonthDay('2026-03-05T23:30:00Z')).toBe('Mar 5')
    expect(formatDateUTC('2026-03-05')).toBe('Mar 5, 2026')
    expect(formatDateUTC('not a date')).toBe('n/a')
    expect(formatDateUTC(null)).toBe('n/a')
  })
})

describe('sortRows', () => {
  const rows = [
    { name: 'b', n: 2 },
    { name: 'a', n: null },
    { name: 'c', n: 5 },
    { name: 'd', n: 2 },
  ]

  it('sorts numbers and puts empty values last in both directions', () => {
    expect(sortRows(rows, 'n', 'desc').map((r) => r.name)).toEqual(['c', 'b', 'd', 'a'])
    expect(sortRows(rows, 'n', 'asc').map((r) => r.name)).toEqual(['b', 'd', 'c', 'a'])
  })

  it('is stable for ties and sorts text case-insensitively', () => {
    expect(sortRows([{ s: 'b' }, { s: 'A' }, { s: 'c' }], 's', 'asc').map((r) => r.s)).toEqual([
      'A',
      'b',
      'c',
    ])
  })
})
