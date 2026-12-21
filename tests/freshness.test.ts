import { describe, it, expect } from 'vitest'
import { bannerState, oldestUpdate, timeAgo } from '../app/utils/freshness'
import type { StatusResponse } from '../app/types'

const NOW = Date.parse('2026-01-10T12:00:00Z')
const hoursAgo = (h: number) => new Date(NOW - h * 3_600_000).toISOString()

const makeStatus = (over: Partial<StatusResponse> = {}): StatusResponse => ({
  generated_at: hoursAgo(0),
  overall: 'ok',
  datasets: {
    mentions: { last_at: hoursAgo(3), stale: false },
    trends: { last_day: '2026-01-10', stale: false },
    predictions: { last_at: hoursAgo(3), stale: false },
    daily_stats: { last_day: '2026-01-09', stale: false },
  },
  sources: [],
  models: [],
  ...over,
})

describe('timeAgo', () => {
  it('formats hours', () => expect(timeAgo(hoursAgo(3), NOW)).toBe('3 hours ago'))
  it('uses singular units', () => expect(timeAgo(hoursAgo(1), NOW)).toBe('1 hour ago'))
  it('formats minutes, days and just now', () => {
    expect(timeAgo(new Date(NOW - 5 * 60_000).toISOString(), NOW)).toBe('5 minutes ago')
    expect(timeAgo(hoursAgo(50), NOW)).toBe('2 days ago')
    expect(timeAgo(new Date(NOW - 10_000).toISOString(), NOW)).toBe('just now')
  })
  it('returns null for null, undefined and invalid values', () => {
    expect(timeAgo(null, NOW)).toBeNull()
    expect(timeAgo(undefined, NOW)).toBeNull()
    expect(timeAgo('nope', NOW)).toBeNull()
  })
})

describe('oldestUpdate', () => {
  it('picks the older of mentions and trends', () => {
    const s = makeStatus()
    s.datasets.mentions.last_at = hoursAgo(1)
    s.datasets.trends.last_day = '2026-01-08'
    expect(oldestUpdate(s)).toBe('2026-01-08')
    s.datasets.trends.last_day = '2026-01-10'
    s.datasets.mentions.last_at = hoursAgo(30)
    expect(oldestUpdate(s)).toBe(hoursAgo(30))
  })
  it('is null when a value is missing or status is absent', () => {
    const s = makeStatus()
    s.datasets.mentions.last_at = null
    expect(oldestUpdate(s)).toBeNull()
    expect(oldestUpdate(null)).toBeNull()
  })
})

describe('bannerState', () => {
  it('shows nothing for ok and for no data', () => {
    expect(bannerState(makeStatus(), NOW).kind).toBe('none')
    expect(bannerState(null, NOW).kind).toBe('none')
  })
  it('names all stale sources when degraded', () => {
    const s = makeStatus({
      overall: 'degraded',
      sources: [
        { name: 'github', last_at: hoursAgo(1), mentions_24h: 5, stale: false },
        { name: 'hackernews', last_at: null, mentions_24h: 0, stale: true },
        { name: 'reddit', last_at: hoursAgo(40), mentions_24h: 0, stale: true },
      ],
    })
    const b = bannerState(s, NOW)
    expect(b.kind).toBe('degraded')
    expect(b.kind === 'degraded' && b.sources).toEqual(['hackernews', 'reddit'])
    expect((b as { message: string }).message).toContain('hackernews, reddit')
    expect((b as { message: string }).message).not.toContain('github')
  })
  it('shows the stale message with time since last update', () => {
    const s = makeStatus({ overall: 'stale' })
    s.datasets.mentions.last_at = hoursAgo(20)
    s.datasets.trends.last_day = '2026-01-10'
    expect(bannerState(s, NOW)).toEqual({
      kind: 'stale',
      message: 'Data is out of date. Last update 20 hours ago.',
    })
  })
  it('drops the time when it is unknown', () => {
    const s = makeStatus({ overall: 'stale' })
    s.datasets.mentions.last_at = null
    expect((bannerState(s, NOW) as { message: string }).message).toBe('Data is out of date.')
  })
})
