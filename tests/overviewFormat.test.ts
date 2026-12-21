import { describe, it, expect } from 'vitest'
import {
  formatVibe,
  formatVibeText,
  formatRankChange,
  signedGrowth,
  formatMentions,
} from '../app/utils/overviewFormat'

describe('overviewFormat', () => {
  it('treats a real 0 as neutral and missing data as n/a', () => {
    expect(formatVibe(0)).toBe('Neutral')
    expect(formatVibe(0.2)).toBe('Neutral')
    expect(formatVibe(0.21)).toBe('Positive')
    expect(formatVibe(-0.5)).toBe('Negative')
    expect(formatVibe(null)).toBe('n/a')
    expect(formatVibe(undefined)).toBe('n/a')
  })

  it('formats sentiment with its score', () => {
    expect(formatVibeText(0.31)).toBe('Positive (+0.31)')
    expect(formatVibeText(0)).toBe('Neutral (0.00)')
    expect(formatVibeText(-0.4)).toBe('Negative (-0.40)')
    expect(formatVibeText(undefined)).toBe('n/a')
  })

  it('signs rank changes once', () => {
    expect(formatRankChange(3)).toBe('+3 ranks')
    expect(formatRankChange(1)).toBe('+1 rank')
    expect(formatRankChange(-2)).toBe('-2 ranks')
    expect(formatRankChange(0)).toBe('no change')
    expect(formatRankChange(null)).toBe('n/a')
  })

  it('never doubles the sign on growth', () => {
    expect(signedGrowth(5)).toBe('+5%')
    expect(signedGrowth(-5)).toBe('-5%')
    expect(signedGrowth(0)).toBe('0%')
    expect(signedGrowth(999)).toBe('999%+')
    expect(signedGrowth(1500)).toBe('999%+')
    expect(signedGrowth(-999)).toBe('-999%+')
  })

  it('formats mentions the same way everywhere', () => {
    expect(formatMentions(1234.6)).toBe('1,235')
    expect(formatMentions(undefined)).toBe('n/a')
  })
})
