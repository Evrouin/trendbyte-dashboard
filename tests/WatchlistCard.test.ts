import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed, ref } from 'vue'
import { readFileSync } from 'node:fs'
import { formatGrowth } from '../app/utils/formatGrowth'

const state = vi.hoisted(() => ({ detail: null as any }))

vi.stubGlobal('computed', computed)
vi.stubGlobal('formatGrowth', formatGrowth)
vi.stubGlobal('toSlug', (s: string) => s.toLowerCase())
vi.stubGlobal('useApiRequest', () => ({
  data: ref(state.detail),
  loading: ref(false),
  error: ref(null),
  retry: vi.fn(),
}))

import WatchlistCard from '../app/components/WatchlistCard.vue'

const TrendBadges = {
  props: ['lifecycle', 'growthPct', 'sources'],
  template: '<span data-test="badges" :data-lifecycle="lifecycle ?? \'\'" />',
}

const detail = (lifecycle: unknown, growth_pct = 50) => ({
  trend: { name: 'Rust', score: 73.4, growth_pct, mentions: 9, sources: ['hn'] },
  lifecycle,
})

const make = (lifecycle: unknown, growth = 50) => {
  state.detail = detail(lifecycle, growth)
  return mount(WatchlistCard, {
    props: { name: 'Rust' },
    global: { stubs: { TrendBadges }, mocks: { formatGrowth } },
  })
}

describe('WatchlistCard', () => {
  it('passes the backend lifecycle phase, not a growth-based one', () => {
    const w = make({ name: 'rust', phase: 'peaking', momentum: 0.1 }, 50)
    expect(w.find('[data-test=badges]').attributes('data-lifecycle')).toBe('peaking')
  })

  it('passes no phase when lifecycle is {}', () => {
    const w = make({}, 50)
    expect(w.find('[data-test=badges]').attributes('data-lifecycle')).toBe('')
  })

  it('labels the score and formats growth', () => {
    const w = make({}, 1500)
    expect(w.text()).toContain('Emergence score (0-100)')
    expect(w.text()).toContain('73')
    expect(w.text()).toContain('999%+')
  })

  it('has no local growth thresholds', () => {
    const src = readFileSync('app/components/WatchlistCard.vue', 'utf8')
    expect(src).not.toMatch(/>\s*10\b/)
    expect(src).not.toMatch(/<\s*-10\b/)
  })
})

describe('trend detail page', () => {
  it('makes no lifecycle request and reads the phase from the detail', () => {
    const src = readFileSync('app/pages/trends/[name].vue', 'utf8')
    expect(src).not.toContain('/lifecycle')
    expect(src).toContain('data.value?.lifecycle')
    expect(src).toContain('NotFoundState')
    expect(src).toContain("error.value?.kind === 'not-found'")
  })
})
