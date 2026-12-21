import { describe, it, expect } from 'vitest'
import {
  buildTrendRows,
  canShowMore,
  nextLimit,
  rankByScore,
  showingText,
  trendsCsv,
} from '../app/utils/trendsList'

const t = (name: string, score: number, growth_pct = 0, mentions = 1, sources = ['hn']) =>
  ({ name, score, growth_pct, mentions, sources }) as never
const LIST = [
  t('Vue', 40, -5, 90),
  t('React', 80, 20, 500, ['hn', 'reddit']),
  t('Rust', 60, 120, 30),
]

describe('trends list', () => {
  it('ranks by score regardless of the current sort', () => {
    expect(rankByScore(LIST)).toEqual({ React: 1, Rust: 2, Vue: 3 })
    const rows = buildTrendRows(LIST, '', 'growth_pct', 'desc')
    expect(rows.map((r) => [r.name, r.rank])).toEqual([
      ['Rust', 2],
      ['React', 1],
      ['Vue', 3],
    ])
  })

  it('filters by name and keeps the rank among all loaded', () => {
    const rows = buildTrendRows(LIST, ' ru', 'score', 'desc')
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ name: 'Rust', rank: 2 })
  })

  it('sorts by name and mentions in both directions', () => {
    expect(buildTrendRows(LIST, '', 'name', 'asc').map((r) => r.name)).toEqual([
      'React',
      'Rust',
      'Vue',
    ])
    expect(buildTrendRows(LIST, '', 'mentions', 'desc').map((r) => r.name)).toEqual([
      'React',
      'Vue',
      'Rust',
    ])
  })

  it('knows when more can be loaded and caps the limit', () => {
    expect(canShowMore(30, 30)).toBe(true)
    expect(canShowMore(12, 30)).toBe(false)
    expect(canShowMore(100, 100)).toBe(false)
    expect(nextLimit(30)).toBe(60)
    expect(nextLimit(90)).toBe(100)
  })

  it('writes CSV in the order shown', () => {
    const rows = buildTrendRows(LIST, '', 'score', 'desc')
    expect(trendsCsv(rows).split('\n')).toEqual([
      'rank,name,score,growth_pct,mentions,sources',
      '1,React,80,20,500,hn; reddit',
      '2,Rust,60,120,30,hn',
      '3,Vue,40,-5,90,hn',
    ])
  })

  it('describes what is shown without implying more can be loaded', () => {
    expect(showingText(30, 30, 553, true, 7)).toBe('Showing 30 of 553 technologies')
    expect(showingText(27, 27, 73, false, 7)).toBe(
      'Showing 27 technologies with a score in the last 7 days',
    )
    expect(showingText(2, 30, 553, true, 7)).toBe('Showing 2 of 30 loaded technologies')
    expect(showingText(1, 1, 1, false, 14)).toBe(
      'Showing 1 technology with a score in the last 14 days',
    )
  })
})
})
