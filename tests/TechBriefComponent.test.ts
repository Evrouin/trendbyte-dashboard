import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed, ref } from 'vue'

const toast = { show: vi.fn(), error: vi.fn() }
vi.stubGlobal('useToast', () => toast)
vi.stubGlobal('computed', computed)
vi.stubGlobal('ref', ref)

import TechBrief from '../app/components/TechBrief.vue'
import DocSection from '../app/components/DocSection.vue'
import DataTable from '../app/components/DataTable.vue'
import Stat from '../app/components/Stat.vue'
import StatStrip from '../app/components/StatStrip.vue'
import Delta from '../app/components/Delta.vue'
import EmptyState from '../app/components/EmptyState.vue'
import PostsTable from '../app/components/PostsTable.vue'
import RelatedTable from '../app/components/RelatedTable.vue'

const detail = (over: Record<string, unknown> = {}) =>
  ({
    trend: {
      name: 'Rust',
      score: 73.4,
      growth_pct: 12.34,
      mentions: 1234,
      sources: ['hackernews', 'reddit'],
      calculated_at: '2026-03-05T10:00:00Z',
      score_version: 2,
      top_url: '',
    },
    explanation: '17 mentions this week vs fewer than 1 expected.',
    breakdown: null,
    history: [
      { score: 50, mentions: 5, calculated_at: '2026-03-01T00:00:00Z' },
      { score: 73, mentions: 9, calculated_at: '2026-03-05T00:00:00Z' },
    ],
    posts: [
      {
        source: 'github',
        url: 'https://x.test/a',
        description: 'A repo',
        stars: 1500,
        collected_at: '2026-03-04T00:00:00Z',
      },
      {
        source: 'hackernews',
        url: 'https://x.test/b',
        description: '',
        stars: 0,
        collected_at: '2026-03-03T00:00:00Z',
      },
    ],
    related: [
      { name: 'Go', score: 0.2 },
      { name: 'Zig', score: -0.9 },
    ],
    lifecycle: { phase: 'peaking' },
    ...over,
  }) as never

const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const make = (d = detail()) =>
  mount(TechBrief, {
    props: { detail: d },
    global: {
      stubs: {
        NuxtLink,
        TechIcon: true,
        WatchlistToggle: true,
        LineChart: true,
        ScoreBreakdown: true,
        SkeletonChart: true,
        ClientOnly: { template: '<div><slot /></div>' },
      },
      components: {
        DocSection,
        DataTable,
        Stat,
        StatStrip,
        Delta,
        EmptyState,
        PostsTable,
        RelatedTable,
      },
    },
  })

describe('TechBrief', () => {
  it('shows labelled key figures with the score out of 100', () => {
    const w = make()
    const text = w.find('[data-test=stat-strip]').text()
    expect(text).toContain('Emergence score')
    expect(text).toContain('73')
    expect(text).toContain('/ 100')
    expect(text).toContain('1,234')
    expect(text).toContain('hackernews, reddit')
    expect(text).toContain('+12.3%')
  })

  it('takes the phase from the API and shows when it was updated', () => {
    const w = make()
    expect(w.find('[data-test=identity-meta]').text()).toContain('Phase: Peaking')
    expect(w.find('[data-test=identity-meta]').text()).toContain('Mar 5, 2026')
    expect(
      make(detail({ lifecycle: {} }))
        .find('[data-test=identity-meta]')
        .text(),
    ).not.toContain('Phase')
  })

  it('links to compare with the display name and to the score explanation', () => {
    const w = make()
    expect(w.find('[data-test=compare-link]').attributes('href')).toBe('/tools/compare?t=Rust')
    expect(w.html()).toContain('/about#score')
  })

  it('renders the explanation, a history caption and a values table', () => {
    const w = make()
    expect(w.find('[data-test=explanation]').text()).toContain('17 mentions')
    expect(w.text()).toContain('Figure 1. Emergence score of Rust, Mar 1, 2026 to Mar 5, 2026.')
    expect(w.find('details table').exists()).toBe(true)
  })

  it('handles missing history, posts and related without errors', () => {
    const w = make(
      detail({ history: [], posts: [], related: [], explanation: null, breakdown: null }),
    )
    expect(w.text()).toContain('Not enough history yet')
    expect(w.text()).toContain('No posts collected yet.')
    expect(w.text()).toContain('No related technologies yet.')
    expect(w.text()).toContain('No breakdown is available')
    expect(w.text()).not.toMatch(/null|NaN|undefined/)
  })

  it('labels points by source and keeps related technologies in API order', () => {
    const w = make()
    expect(w.text()).toContain('1,500 stars')
    const related = w
      .findAll('table')
      .at(-1)!
      .findAll('tbody tr')
      .map((r) => r.find('a').text())
    expect(related).toEqual(['Go', 'Zig'])
    expect(w.text()).toContain('A value between -1 and 1 is a correlation')
  })

  it('opens post links in a new tab with a hint for screen readers', () => {
    const link = make().find('a[target=_blank]')
    expect(link.attributes('rel')).toBe('noopener noreferrer')
    expect(link.find('.sr-only').text()).toBe('(opens in a new tab)')
  })

  it('does not use glass cards', () => {
    expect(make().html()).not.toContain('glass-card')
  })
})
