import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed } from 'vue'
import FreshnessIndicator from '../app/components/FreshnessIndicator.vue'
import StaleBanner from '../app/components/StaleBanner.vue'
import type { StatusResponse } from '../app/types'

vi.stubGlobal('computed', computed)

afterEach(() => vi.useRealTimers())

const status = (over: Partial<StatusResponse> = {}): StatusResponse => ({
  generated_at: new Date().toISOString(),
  overall: 'ok',
  datasets: {
    mentions: { last_at: new Date(Date.now() - 3 * 3_600_000).toISOString(), stale: false },
    trends: { last_day: new Date().toISOString().slice(0, 10), stale: false },
    predictions: { last_at: null, stale: false },
    daily_stats: { last_day: null, stale: false },
  },
  sources: [],
  models: [],
  ...over,
})

describe('FreshnessIndicator', () => {
  it('renders nothing without status (loading or failed request)', () => {
    expect(mount(FreshnessIndicator, { props: { status: null } }).text()).toBe('')
    expect(mount(FreshnessIndicator, { props: {} }).text()).toBe('')
  })
  it('renders Updated X ago', () => {
    expect(mount(FreshnessIndicator, { props: { status: status() } }).text()).toMatch(
      /^Updated \d+ hours? ago$/,
    )
  })
  it('renders nothing when values are null', () => {
    const s = status()
    s.datasets.mentions.last_at = null
    expect(mount(FreshnessIndicator, { props: { status: s } }).text()).toBe('')
  })
})

describe('StaleBanner', () => {
  it('is hidden for ok and when status is missing', () => {
    expect(
      mount(StaleBanner, { props: { status: status() } })
        .find('[role=status]')
        .exists(),
    ).toBe(false)
    expect(
      mount(StaleBanner, { props: { status: null } })
        .find('[role=status]')
        .exists(),
    ).toBe(false)
  })
  it('shows a soft notice with source names when degraded', () => {
    const w = mount(StaleBanner, {
      props: {
        status: status({
          overall: 'degraded',
          sources: [{ name: 'reddit', last_at: null, mentions_24h: 0, stale: true }],
        }),
      },
    })
    expect(w.find('[role=status]').text()).toContain('reddit')
  })
  it('shows the out-of-date banner when stale', () => {
    const w = mount(StaleBanner, { props: { status: status({ overall: 'stale' }) } })
    expect(w.find('[role=status]').text()).toMatch(/^Data is out of date\. Last update .+ ago\.$/)
  })
})
