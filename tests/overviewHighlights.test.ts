import { describe, it, expect } from 'vitest'
import { monthlyHighlights, sustainedHype, weeklyHighlights } from '../app/utils/overviewHighlights'

describe('overview highlights', () => {
  it('builds weekly rows and skips the ones without a value', () => {
    const rows = weeklyHighlights({
      most_discussed: { name: 'Python', mentions: 1234 },
      rising_tool: { name: 'Bun', growth_pct: 200 },
      faded: {},
      community_vibe: { top_positive: 'Rust', average_sentiment: 0.31 },
    })
    expect(rows.map((r) => r.key)).toEqual(['discussed', 'rising', 'sentiment', 'positive'])
    expect(rows[0]!.detail).toBe('1,234 mentions')
    expect(rows[1]!.detail).toBe('+200% week over week')
    expect(rows[2]).toMatchObject({ name: null, detail: 'Positive (+0.31)' })
    expect(rows[3]).toMatchObject({ label: 'Most positive about', name: 'Rust', detail: '' })
  })

  it('shows the fading row with a down tone when there is one', () => {
    const rows = weeklyHighlights({ faded: { name: 'jQuery', growth_pct: -12 } })
    expect(rows[0]).toMatchObject({
      label: 'Fading',
      name: 'jQuery',
      detail: '-12% week over week',
      tone: 'down',
    })
  })

  it('treats a real zero sentiment as neutral, not missing', () => {
    const rows = weeklyHighlights({ community_vibe: { average_sentiment: 0 } })
    expect(rows).toHaveLength(1)
    expect(rows[0]!.detail).toBe('Neutral (0.00)')
  })

  it('handles empty or missing content', () => {
    expect(weeklyHighlights(null)).toEqual([])
    expect(weeklyHighlights({})).toEqual([])
    expect(monthlyHighlights(undefined)).toEqual([])
  })

  it('builds monthly rows with signed rank changes', () => {
    const rows = monthlyHighlights({
      big_mover: { name: 'Zig', rank_change: 3 },
      under_radar: { name: 'Elm' },
    })
    expect(rows[0]).toMatchObject({ detail: '+3 ranks', tone: 'up' })
    expect(rows[1]).toMatchObject({ label: 'Under the radar', name: 'Elm' })
    expect(monthlyHighlights({ big_mover: { name: 'X', rank_change: -2 } })[0]!.tone).toBe('down')
  })

  it('lists sustained hype names, capped and without blanks', () => {
    const m = { sustained_hype: [{ name: 'A' }, { name: '' }, { name: 'B' }, {}, { name: 'C' }] }
    expect(sustainedHype(m)).toEqual(['A', 'B', 'C'])
    expect(sustainedHype(m, 2)).toEqual(['A', 'B'])
    expect(sustainedHype(null)).toEqual([])
  })
})
