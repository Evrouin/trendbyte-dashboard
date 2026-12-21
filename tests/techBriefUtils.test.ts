import { describe, it, expect } from 'vitest'
import { didYouMean, historyLabels, historyRange, postPointsLabel } from '../app/utils/techBrief'

const NAMES = ['React', 'React Native', 'Redux', 'Vue', 'Rust', 'Node.js', 'TypeScript', 'Go']
const h = (iso: string, score = 1) => ({ calculated_at: iso, score, mentions: 1 })

describe('didYouMean', () => {
  it('finds names by prefix, substring and small typos', () => {
    expect(didYouMean('reac', NAMES)).toEqual(['React', 'React Native'])
    expect(didYouMean('reactt', NAMES)[0]).toBe('React')
    expect(didYouMean('typescipt', NAMES)).toEqual(['TypeScript'])
    expect(didYouMean('nodejs', NAMES)).toEqual(['Node.js'])
  })

  it('returns nothing for noise, very short input, or the exact name', () => {
    expect(didYouMean('zzzzzz', NAMES)).toEqual([])
    expect(didYouMean('a', NAMES)).toEqual([])
    expect(didYouMean('React', NAMES)).not.toContain('React')
  })

  it('caps the number of suggestions', () => {
    expect(didYouMean('re', NAMES, 1)).toHaveLength(1)
  })
})

describe('history helpers', () => {
  it('uses month and day within a year and adds the year across years', () => {
    expect(historyLabels([h('2026-03-01T00:00:00Z'), h('2026-03-08T00:00:00Z')])).toEqual([
      'Mar 1',
      'Mar 8',
    ])
    expect(historyLabels([h('2025-12-28T00:00:00Z'), h('2026-01-04T00:00:00Z')])).toEqual([
      'Dec 28, 2025',
      'Jan 4, 2026',
    ])
  })

  it('describes the range', () => {
    expect(historyRange([h('2026-03-01T00:00:00Z'), h('2026-03-28T00:00:00Z')])).toBe(
      'Mar 1, 2026 to Mar 28, 2026',
    )
    expect(historyRange([])).toBe('')
  })

  it('labels points by source', () => {
    expect(postPointsLabel('github')).toBe('stars')
    expect(postPointsLabel('github_trending')).toBe('stars')
    expect(postPointsLabel('hackernews')).toBe('points')
  })
})
