import { describe, it, expect } from 'vitest'
import {
  formatMetric,
  formatAboutDate,
  modelMetricRows,
  baselineRows,
  constantRows,
  groupModels,
  benchmarkRows,
  sortSources,
  barPercent,
  sourceHasData,
  reviewShares,
} from '../app/utils/aboutData'
import type { MethodologyResponse } from '../app/types'

type Model = MethodologyResponse['predictions']['models'][number]
const model = (name: string, metrics: Model['metrics']): Model => ({
  name,
  version: 1,
  metrics,
  created_at: '2026-12-01T00:00:00Z',
  is_active: true,
})

describe('formatting', () => {
  it('formats metrics and never prints null or NaN', () => {
    expect(formatMetric(null)).toBe('n/a')
    expect(formatMetric(undefined)).toBe('n/a')
    expect(formatMetric(NaN)).toBe('n/a')
    expect(formatMetric(0.12345)).toBe('0.123')
    expect(formatMetric(0)).toBe('0')
  })

  it('formats dates', () => {
    expect(formatAboutDate(null)).toBe('n/a')
    expect(formatAboutDate('garbage')).toBe('n/a')
    expect(formatAboutDate('2026-01-02')).toBe('Jan 2, 2026')
  })

  it('skips null model metrics but keeps baseline columns', () => {
    expect(modelMetricRows({ pr_auc: 0.5, roc_auc: null }).map((r) => r.key)).toEqual(['pr_auc'])
    expect(
      baselineRows({ x: { pr_auc: null, precision_at_10: 1, roc_auc: 1, prevalence: 1 } })[0]!
        .cells[0]!.value,
    ).toBe('n/a')
  })

  it('humanizes constants with a capital first letter', () => {
    expect(constantRows({ recent_days: 7 })).toEqual([
      { key: 'recent_days', label: 'Recent days', value: '7' },
    ])
  })
})

describe('groupModels', () => {
  it('treats a model with any baseline metric key as benchmark, whatever its name', () => {
    const g = groupModels([
      model('category', { macro_f1: 0.3 }),
      model('whatever', { pr_auc: 0.2 }),
      model('is_tech', { f1: 0.8 }),
      model('nulls', { roc_auc: null }),
    ])
    expect(g.benchmark.map((m) => m.name)).toEqual(['whatever', 'nulls'])
    expect(g.supporting.map((m) => m.name)).toEqual(['category', 'is_tech'])
  })

  it('handles missing input', () => {
    expect(groupModels(undefined)).toEqual({ benchmark: [], supporting: [] })
  })
})

describe('benchmarkRows', () => {
  const baselines = {
    rule: { pr_auc: 0.1, precision_at_10: null, roc_auc: 0.9, prevalence: 0.06 },
    random: { pr_auc: null, precision_at_10: null, roc_auc: 0.5, prevalence: 0.06 },
  }
  const rows = benchmarkRows(
    [model('m', { pr_auc: 0.2, precision_at_10: 0.3, roc_auc: 0.9, prevalence: 0.06 })],
    baselines,
  )

  it('lists models before baselines', () => {
    expect(rows.map((r) => r.kind)).toEqual(['model', 'baseline', 'baseline'])
  })

  it('marks best per column, allows ties, ignores nulls, never ranks prevalence', () => {
    const best = (i: number) => rows[i]!.cells.map((c) => c.best)
    expect(best(0)).toEqual([true, true, true, false])
    expect(best(1)).toEqual([false, false, true, false])
    expect(best(2)).toEqual([false, false, false, false])
  })

  it('shows n/a for null values', () => {
    expect(rows[2]!.cells[0]!.value).toBe('n/a')
  })

  it('marks nothing when a column has no values', () => {
    const r = benchmarkRows([], {
      a: { pr_auc: null, precision_at_10: null, roc_auc: null, prevalence: null },
    })
    expect(r[0]!.cells.every((c) => !c.best && c.value === 'n/a')).toBe(true)
  })
})

describe('sources', () => {
  const src = (name: string, mentions_14d: number, last_at: string | null = 'x') => ({
    name,
    description: '',
    last_at,
    mentions_14d,
  })
  it('sorts by mentions descending without mutating', () => {
    const input = [src('b', 1), src('a', 5), src('c', 5)]
    expect(sortSources(input).map((s) => s.name)).toEqual(['a', 'c', 'b'])
    expect(input.map((s) => s.name)).toEqual(['b', 'a', 'c'])
  })
  it('scales bars to the largest value', () => {
    expect(barPercent(50, 200)).toBe(25)
    expect(barPercent(0, 200)).toBe(0)
    expect(barPercent(5, 0)).toBe(0)
    expect(barPercent(null, 10)).toBe(0)
  })
  it('flags sources without data', () => {
    expect(sourceHasData(src('a', 0))).toBe(false)
    expect(sourceHasData(src('a', 3, null))).toBe(false)
    expect(sourceHasData(src('a', 3))).toBe(true)
  })
})

describe('reviewShares', () => {
  it('computes proportions', () => {
    const r = reviewShares({ approved: 1, candidate: 2, rejected: 1 })
    expect(r.total).toBe(4)
    expect(r.parts.map((p) => p.percent)).toEqual([25, 50, 25])
  })
  it('gives zero percent for a zero total', () => {
    const r = reviewShares({ approved: 0, candidate: 0, rejected: 0 })
    expect(r.total).toBe(0)
    expect(r.parts.map((p) => p.percent)).toEqual([0, 0, 0])
  })
  it('treats invalid counts as zero', () => {
    const r = reviewShares({ approved: NaN, candidate: -3, rejected: 2 })
    expect(r.parts.map((p) => p.percent)).toEqual([0, 0, 100])
  })
})
