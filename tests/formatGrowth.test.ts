import { describe, it, expect } from 'vitest'
import { formatGrowth } from '../app/utils/formatGrowth'

describe('formatGrowth', () => {
  it('marks values at the backend clamp as "at least"', () => {
    expect(formatGrowth(999)).toBe('999%+')
    expect(formatGrowth(1500)).toBe('999%+')
    expect(formatGrowth(-999)).toBe('-999%+')
  })

  it('keeps one decimal otherwise', () => {
    expect(formatGrowth(12.34)).toBe('12.3%')
    expect(formatGrowth(-4.56)).toBe('-4.6%')
    expect(formatGrowth(10)).toBe('10%')
  })

  it('handles empty values', () => {
    expect(formatGrowth(0)).toBe('0%')
    expect(formatGrowth(undefined)).toBe('0%')
    expect(formatGrowth(null)).toBe('0%')
    expect(formatGrowth(NaN)).toBe('0%')
  })
})
