import { describe, it, expect } from 'vitest'
import {
  predictionStrength,
  withStrength,
  formatTimesBaseRate,
  visibleReasons,
  predictionDetails,
  formatAsOf,
} from '../app/utils/predictionStrength'

describe('predictionStrength', () => {
  it('uses the label when present, ignoring raw confidence', () => {
    expect(predictionStrength({ confidence_label: 'low', confidence: 0.99 } as any, 0, 3)).toBe(
      'low',
    )
    expect(predictionStrength({ confidence_label: 'high', confidence: 0.01 } as any, 2, 3)).toBe(
      'high',
    )
  })

  it('falls back to list position in thirds when the label is absent', () => {
    const list = Array.from({ length: 6 }, () => ({ confidence: 0.5 }))
    expect(withStrength(list).map((r) => r.strength)).toEqual([
      'high',
      'high',
      'medium',
      'medium',
      'low',
      'low',
    ])
  })

  it('does not threshold raw confidence in the fallback', () => {
    const list = [{ confidence: 0.01 }, { confidence: 0.99 }, { confidence: 0.5 }]
    expect(withStrength(list).map((r) => r.strength)).toEqual(['high', 'medium', 'low'])
  })

  it('fills all three buckets for 0.30, 0.15, 0.05 with labels', () => {
    const list = [
      { confidence: 0.3, confidence_label: 'high' as const },
      { confidence: 0.15, confidence_label: 'medium' as const },
      { confidence: 0.05, confidence_label: 'low' as const },
    ]
    expect(withStrength(list).map((r) => r.strength)).toEqual(['high', 'medium', 'low'])
  })
})

describe('formatTimesBaseRate', () => {
  it('formats N with one decimal', () => {
    expect(formatTimesBaseRate(0.3, 0.1)).toBe('about 3.0 times the usual rate')
    expect(formatTimesBaseRate(0.15, 0.1)).toBe('about 1.5 times the usual rate')
  })
  it('returns null without a base rate', () => {
    expect(formatTimesBaseRate(0.3, null)).toBeNull()
    expect(formatTimesBaseRate(0.3, undefined)).toBeNull()
    expect(formatTimesBaseRate(0.3, 0)).toBeNull()
  })
})

describe('visibleReasons', () => {
  it('returns [] for empty or missing', () => {
    expect(visibleReasons([])).toEqual([])
    expect(visibleReasons(undefined)).toEqual([])
  })
  it('caps at 4', () => {
    expect(visibleReasons(['a', 'b', 'c', 'd', 'e'])).toEqual(['a', 'b', 'c', 'd'])
  })
})

describe('predictionDetails', () => {
  it('prefers reasons over signals', () => {
    expect(predictionDetails({ reasons: ['r1'], signals: ['model'], source: 'model' })).toEqual([
      'r1',
    ])
  })
  it('shows nothing for a model row with no reasons', () => {
    expect(predictionDetails({ reasons: [], signals: ['model'], source: 'model' })).toEqual([])
  })
  it('falls back to formatted signals for rule rows', () => {
    expect(
      predictionDetails({
        reasons: [],
        signals: ['new_multi_source', 'multi_source_3'],
        source: 'rule',
      }),
    ).toEqual(['New across multiple sources', 'Detected in 3 sources'])
  })
})

describe('formatAsOf', () => {
  it('returns null for null or invalid', () => {
    expect(formatAsOf(null)).toBeNull()
    expect(formatAsOf('nope')).toBeNull()
  })
  it('formats a date in UTC', () => {
    expect(formatAsOf('2026-01-05T23:30:00Z')).toBe('Jan 5, 2026')
  })
})
