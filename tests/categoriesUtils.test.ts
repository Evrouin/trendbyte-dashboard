import { describe, it, expect } from 'vitest'
import {
  categoryId,
  categoryLabel,
  emptyCategories,
  hasMentions,
  orderedSections,
  summarizeCategories,
} from '../app/utils/categories'

const C = [
  {
    category: 'web',
    trends: [
      { name: 'React', score: 50 },
      { name: 'Vue', score: 70 },
    ],
  },
  { category: 'ai', trends: [{ name: 'Claude', score: 90, mentions: 10 }] },
  { category: 'gaming', trends: [] },
  { category: 'devops', trends: [{ name: 'Docker', score: 70 }] },
]

describe('categories utils', () => {
  it('labels known keys and capitalises unknown ones', () => {
    expect(categoryLabel('ai')).toBe('AI')
    expect(categoryLabel('devops')).toBe('DevOps')
    expect(categoryLabel('robotics')).toBe('Robotics')
    expect(categoryLabel('')).toBe('n/a')
  })

  it('builds safe anchor ids', () => {
    expect(categoryId('ai')).toBe('cat-ai')
    expect(categoryId('Data & ML')).toBe('cat-data-ml')
  })

  it('summarizes by top score, ties in API order, skipping empty categories', () => {
    const s = summarizeCategories(C)
    expect(s.map((r) => r.key)).toEqual(['ai', 'web', 'devops'])
    expect(s[1]).toMatchObject({ topName: 'Vue', topScore: 70, count: 2 })
    expect(s.some((r) => 'order' in r)).toBe(false)
  })

  it('lists empty categories separately and orders sections like the summary', () => {
    expect(emptyCategories(C)).toEqual(['Gaming'])
    expect(orderedSections(C).map((c) => c.category)).toEqual(['ai', 'web', 'devops'])
  })

  it('shows the mentions column only when the API sends mentions', () => {
    expect(hasMentions(C)).toBe(true)
    expect(hasMentions([{ category: 'web', trends: [{ name: 'A', score: 1 }] }])).toBe(false)
  })
})
