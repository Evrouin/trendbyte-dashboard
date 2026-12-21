import { describe, it, expect } from 'vitest'
import { formatAsOf, predictionDetails, visibleReasons } from '../app/utils/predictionStrength'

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
