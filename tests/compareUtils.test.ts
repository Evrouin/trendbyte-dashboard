import { describe, it, expect } from 'vitest'
import {
  addBlockReason,
  buildCompareRows,
  compareCsv,
  cutRange,
  indexSeries,
  rangeCaption,
  toSeries,
} from '../app/utils/compare'

const s = (name: string, dates: string[], values: number[]) => ({
  name,
  labels: dates,
  dates,
  values,
})
const detail = (history: [string, number][], extra: Record<string, unknown> = {}) =>
  ({
    trend: { score: 60, growth_pct: 5, mentions: 100, sources: ['a', 'b'] },
    history: history.map(([d, score]) => ({ calculated_at: d, score, mentions: 1 })),
    lifecycle: { phase: 'rising' },
    ...extra,
  }) as never

describe('compare utils', () => {
  it('builds a series with dates and rounded scores, or null without history', () => {
    expect(toSeries('A', detail([['2026-03-01T00:00:00Z', 40.6]]))!.values).toEqual([41])
    expect(toSeries('A', detail([]))).toBeNull()
    expect(toSeries('A', null)).toBeNull()
  })

  it('cuts to the last N days counted from the newest point of any series', () => {
    const a = s('A', ['2026-03-01', '2026-03-20', '2026-03-30'], [1, 2, 3])
    const b = s('B', ['2026-03-10', '2026-03-28'], [5, 6])
    const out = cutRange([a, b], '30')
    expect(out[0]!.values).toEqual([1, 2, 3])
    const short = cutRange([a, b], '90')
    expect(short[0]!.values).toEqual([1, 2, 3])
    const tight = cutRange([a, b], '30')
    expect(tight[1]!.values).toEqual([5, 6])
    expect(cutRange([a], 'all')).toEqual([a])
  })

  it('indexes to 100 at the first day every series has a value', () => {
    const a = s('A', ['2026-03-01', '2026-03-02', '2026-03-03'], [10, 20, 40])
    const b = s('B', ['2026-03-02', '2026-03-03'], [50, 25])
    const [ia, ib] = indexSeries([a, b])
    expect(ia!.values).toEqual([50, 100, 200])
    expect(ib!.values).toEqual([100, 50])
  })

  it('indexes each series on its own first value when there is no shared day', () => {
    const a = s('A', ['2026-03-01'], [10])
    const b = s('B', ['2026-04-01'], [20])
    const [ia, ib] = indexSeries([a, b])
    expect(ia!.values).toEqual([100])
    expect(ib!.values).toEqual([100])
  })

  it('does not divide by zero', () => {
    const out = indexSeries([s('A', ['2026-03-01'], [0])])
    expect(out[0]!.values).toEqual([0])
  })

  it('builds table rows, with failures kept as rows', () => {
    const rows = buildCompareRows(
      ['A', 'Broken'],
      {
        A: {
          status: 'ok',
          error: null,
          data: detail([
            ['2026-03-01T00:00:00Z', 40],
            ['2026-03-05T00:00:00Z', 55],
          ]),
        },
        Broken: { status: 'error', error: null, data: null },
      },
      'all',
    )
    expect(rows[0]).toMatchObject({ name: 'A', score: 60, change: 15, sources: 2, phase: 'rising' })
    expect(rows[1]).toMatchObject({ status: 'error', score: null, change: null, phase: null })
  })

  it('writes CSV by day with empty cells for gaps', () => {
    const csv = compareCsv([
      s('A', ['2026-03-01', '2026-03-02'], [1, 2]),
      s('B, Inc', ['2026-03-02'], [9]),
    ])
    expect(csv.split('\n')).toEqual(['date,A,"B, Inc"', '2026-03-01,1,', '2026-03-02,2,9'])
  })

  it('explains why an add is blocked', () => {
    expect(addBlockReason(['A', 'B'], 'a')).toBe('duplicate')
    expect(addBlockReason(['1', '2', '3', '4', '5'], 'X')).toBe('full')
    expect(addBlockReason(['1'], 'X')).toBeNull()
  })

  it('captions ranges', () => {
    expect(rangeCaption('30')).toBe('over the last 30 days')
    expect(rangeCaption('all')).toBe('over the full history')
  })
})

describe('hasSharedDay', () => {
  it('is true with one series or a common day, false otherwise', async () => {
    const { hasSharedDay } = await import('../app/utils/compare')
    const a = { name: 'A', labels: [], values: [1], dates: ['2026-03-01T00:00:00Z'] }
    const b = { name: 'B', labels: [], values: [1], dates: ['2026-03-01T12:00:00Z'] }
    const c = { name: 'C', labels: [], values: [1], dates: ['2026-04-01'] }
    expect(hasSharedDay([a])).toBe(true)
    expect(hasSharedDay([a, b])).toBe(true)
    expect(hasSharedDay([a, c])).toBe(false)
  })
})
