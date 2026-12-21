import { describe, it, expect } from 'vitest'
import {
  dayHeading,
  domainOf,
  groupByDay,
  headline,
  newsTime,
  pointsCaption,
  rangeText,
} from '../app/utils/news'

const NOW = Date.parse('2026-03-10T15:00:00Z')
const item = (collected_at: string, over: Record<string, unknown> = {}) =>
  ({
    source: 'hackernews',
    name: 'React',
    url: 'https://www.example.com/a',
    description: 'A post',
    stars: 5,
    collected_at,
    ...over,
  }) as never

describe('news helpers', () => {
  it('names days relative to today in UTC', () => {
    expect(dayHeading('2026-03-10', NOW)).toBe('Today')
    expect(dayHeading('2026-03-09', NOW)).toBe('Yesterday')
    expect(dayHeading('2026-03-05', NOW)).toBe('Mar 5')
    expect(dayHeading('2025-12-30', NOW)).toBe('Dec 30, 2025')
    expect(dayHeading('bad', NOW)).toBe('n/a')
  })

  it('groups newest day first and newest item first, near midnight UTC', () => {
    const groups = groupByDay(
      [
        item('2026-03-09T23:59:00Z', { name: 'late' }),
        item('2026-03-10T00:01:00Z', { name: 'early' }),
        item('2026-03-10T12:00:00Z', { name: 'noon' }),
        item('not a date', { name: 'bad' }),
      ],
      NOW,
    )
    expect(groups.map((g) => g.heading)).toEqual(['Today', 'Yesterday'])
    expect(groups[0]!.items.map((i) => i.name)).toEqual(['noon', 'early'])
    expect(groups[1]!.items.map((i) => i.name)).toEqual(['late'])
  })

  it('formats times in UTC', () => {
    expect(newsTime('2026-03-10T09:05:00Z')).toBe('09:05')
    expect(newsTime('x')).toBe('n/a')
  })

  it('shows the site instead of a raw URL when there is no description', () => {
    expect(domainOf('https://www.example.com/path?q=1')).toBe('example.com')
    expect(domainOf('not a url')).toBeNull()
    expect(headline({ description: '  ', url: 'https://news.site.io/x' })).toBe('news.site.io')
    expect(headline({ description: 'Title', url: 'https://x.io' })).toBe('Title')
    expect(headline({ description: '', url: 'garbage' })).toBe('Untitled post')
  })

  it('explains points only for sources that are present', () => {
    expect(pointsCaption(['hackernews'])).toBe('Points are points on Hacker News.')
    expect(pointsCaption(['hackernews', 'github', 'reddit'])).toBe(
      'Points are points on Hacker News, stars on GitHub and upvotes on Reddit.',
    )
    expect(pointsCaption(['github_trending'])).toBe('Points are stars on GitHub.')
    expect(pointsCaption(['lobsters'])).toBe('Points are the score each source gives a post.')
    expect(pointsCaption(['reddit'])).not.toContain('GitHub')
  })

  it('describes the active range', () => {
    expect(rangeText('2026-03-03', '2026-03-10')).toBe('Mar 3 to Mar 10, 2026 (UTC)')
    expect(rangeText('', '2026-03-10')).toBe('')
  })
})
