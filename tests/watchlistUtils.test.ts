import { describe, it, expect } from 'vitest'
import {
  buildWatchlistRows,
  scoreChange,
  sparkLabel,
  summarize,
  summaryText,
  watchlistCsv,
  parseImportNames,
  exactName,
} from '../app/utils/watchlist'

const entry = (status: string, extra: Record<string, unknown> = {}) =>
  ({
    status,
    error: null,
    data:
      status === 'ok'
        ? {
            trend: {
              score: 73.4,
              growth_pct: 50,
              mentions: 1200,
              calculated_at: '2026-03-05T10:00:00Z',
            },
            history: [{ score: 40 }, { score: 55 }, { score: 62 }],
            lifecycle: { phase: 'peaking' },
            ...extra,
          }
        : null,
  }) as never

describe('watchlist utils', () => {
  it('builds rows from loaded, failed and missing entries', () => {
    const rows = buildWatchlistRows(['React', 'Ghost', 'New'], {
      React: entry('ok'),
      Ghost: entry('notFound'),
    })
    expect(rows[0]).toMatchObject({
      name: 'React',
      score: 73.4,
      change: 22,
      phase: 'peaking',
      growth: 50,
    })
    expect(rows[1]).toMatchObject({ status: 'notFound', score: null, change: null, phase: null })
    expect(rows[2]!.status).toBe('idle')
  })

  it('takes the phase from the API, whatever the growth is', () => {
    const rows = buildWatchlistRows(['A'], { A: entry('ok') })
    expect(rows[0]!.growth).toBe(50)
    expect(rows[0]!.phase).toBe('peaking')
  })

  it('computes change and describes the sparkline', () => {
    expect(scoreChange([1])).toBeNull()
    expect(scoreChange([10, 4])).toBe(-6)
    expect(sparkLabel([10, 22])).toBe('Score up 12 points across 2 data points')
    expect(sparkLabel([10, 4])).toBe('Score down 6 points across 2 data points')
    expect(sparkLabel([5, 5])).toBe('Score flat across 2 data points')
    expect(sparkLabel([])).toContain('Not enough history')
  })

  it('summarizes counts and the latest update', () => {
    const rows = buildWatchlistRows(['A', 'B', 'C'], {
      A: entry('ok'),
      B: entry('error'),
      C: entry('ok', { lifecycle: { phase: 'rising' } }),
    })
    const s = summarize(rows)
    expect(s).toMatchObject({ total: 3, loaded: 2, failed: 1, errored: 1, rising: 1 })
    expect(summaryText(s)).toBe('3 technologies, 1 rising, updated Mar 5, 2026 UTC')
    expect(summaryText(summarize([]))).toBe('No technologies yet')
  })

  it('does not count not-found rows as retryable', () => {
    const rows = buildWatchlistRows(['Ghost'], { Ghost: entry('notFound') })
    expect(summarize(rows)).toMatchObject({ failed: 1, errored: 0 })
  })

  it('writes CSV with escaping and n/a-free empty cells', () => {
    const rows = buildWatchlistRows(['C++', 'Say "hi", ok'], { 'C++': entry('ok') })
    const csv = watchlistCsv(rows).split('\n')
    expect(csv[0]).toBe('name,score,change_points,growth_pct,mentions,phase')
    expect(csv[1]).toBe('C++,73.4,22,50,1200,peaking')
    expect(csv[2]).toBe('"Say ""hi"", ok",,,,,')
  })

  it('parses imports and matches exact names', () => {
    expect(parseImportNames('React, Vue,react,,Go')).toEqual(['React', 'Vue', 'Go'])
    expect(parseImportNames(['A,B'])).toEqual(['A', 'B'])
    expect(parseImportNames(undefined)).toEqual([])
    expect(exactName(['React', 'Vue'], ' react ')).toBe('React')
    expect(exactName(['React'], 'reactt')).toBeNull()
  })
})
