import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed, ref, watch } from 'vue'

const status = ref('idle')
const data = ref<unknown>(null)
const retry = vi.fn()
const granularity = ref('weekly')
const seo = vi.fn()

vi.stubGlobal('useRoute', () => ({ params: { name: 'Reactt' } }))
vi.stubGlobal('useTechNames', () => ({ names: ref(['React', 'Vue']) }))
vi.stubGlobal('useApiRequest', () => ({
  data: ref({
    trends: [
      { name: 'React', score: 80 },
      { name: 'Rust', score: 70 },
    ],
  }),
}))
vi.stubGlobal('useSeoMeta', seo)
vi.stubGlobal('useHead', vi.fn())
vi.stubGlobal('useToast', () => ({ show: vi.fn(), error: vi.fn() }))
vi.stubGlobal('navigateTo', vi.fn())
vi.stubGlobal('computed', computed)
vi.stubGlobal('ref', ref)
vi.stubGlobal('watch', watch)
vi.mock('../app/composables/useTrendDetail', () => ({
  useTrendDetail: () => ({ data, status, error: ref({ message: 'Server error' }), retry }),
}))
const other = ref<Record<string, unknown>>({})
const otherPending = ref(0)
const retryOther = vi.fn()
vi.mock('../app/composables/useTrendDetails', () => ({
  useTrendDetails: () => ({ entries: other, pendingCount: otherPending, retry: retryOther }),
}))
vi.mock('../app/composables/useQueryState', async (orig) => {
  const real = await orig<typeof import('../app/composables/useQueryState')>()
  return { ...real, useQueryState: () => granularity }
})

import Page from '../app/pages/trends/[name].vue'
import EmptyState from '../app/components/EmptyState.vue'
import DocSection from '../app/components/DocSection.vue'
import DataTable from '../app/components/DataTable.vue'
import SegmentedControl from '../app/components/SegmentedControl.vue'
import PageToc from '../app/components/PageToc.vue'
import TrendHeader from '../app/components/TrendHeader.vue'
import ScoreBreakdown from '../app/components/ScoreBreakdown.vue'
import SourcesTable from '../app/components/SourcesTable.vue'
import PostsTable from '../app/components/PostsTable.vue'
import RelatedTable from '../app/components/RelatedTable.vue'
import Stat from '../app/components/Stat.vue'
import StatStrip from '../app/components/StatStrip.vue'
import Delta from '../app/components/Delta.vue'

const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const ClientOnly = { template: '<div><slot /></div>' }
const detail = () => ({
  trend: {
    name: 'React',
    score: 80,
    growth_pct: 5,
    mentions: 9,
    sources: ['hackernews'],
    calculated_at: '2026-03-05T10:00:00Z',
    score_version: 2,
  },
  explanation: 'Because.',
  breakdown: { recent_mentions: 9, sources: ['hackernews'] },
  history: [
    { score: 50, mentions: 1, calculated_at: '2026-03-01T00:00:00Z' },
    { score: 60, mentions: 2, calculated_at: '2026-03-08T00:00:00Z' },
  ],
  posts: [],
  related: [],
  lifecycle: { phase: 'rising' },
})
const make = () =>
  mount(Page, {
    global: {
      stubs: {
        NuxtLink,
        ClientOnly,
        TechIcon: true,
        WatchlistToggle: true,
        LineChart: { template: '<div data-test="chart" />' },
        Skeleton: true,
        SkeletonCard: true,
        SkeletonChart: true,
      },
      components: {
        EmptyState,
        DocSection,
        DataTable,
        SegmentedControl,
        PageToc,
        TrendHeader,
        ScoreBreakdown,
        SourcesTable,
        PostsTable,
        RelatedTable,
        Stat,
        StatStrip,
        Delta,
      },
    },
  })

beforeEach(() => {
  status.value = 'idle'
  data.value = null
  granularity.value = 'weekly'
  other.value = {}
  otherPending.value = 0
  retryOther.mockClear()
  retry.mockClear()
  seo.mockClear()
})

describe('trend detail page history', () => {
  it('never shows weekly points under a daily label while daily is loading', () => {
    status.value = 'ok'
    data.value = detail()
    granularity.value = 'daily'
    otherPending.value = 1
    const w = make()
    expect(w.find('[data-test=caption]').exists()).toBe(false)
    expect(w.find('[data-test=chart]').exists()).toBe(false)
  })

  it('shows a retry when the daily history failed, not the weekly data', async () => {
    status.value = 'ok'
    data.value = detail()
    granularity.value = 'monthly'
    other.value = { Reactt: { status: 'error', data: null, error: null } }
    const w = make()
    expect(w.text()).toContain('Could not load the monthly history')
    expect(w.find('[data-test=chart]').exists()).toBe(false)
    await w.find('[data-test=history-retry]').trigger('click')
    expect(retryOther).toHaveBeenCalledWith('Reactt')
  })

  it('shows the other granularity once it has loaded, labelled as such', () => {
    status.value = 'ok'
    data.value = detail()
    granularity.value = 'daily'
    other.value = {
      Reactt: {
        status: 'ok',
        error: null,
        data: {
          history: [
            { score: 10, mentions: 1, calculated_at: '2026-03-01T00:00:00Z' },
            { score: 20, mentions: 1, calculated_at: '2026-03-02T00:00:00Z' },
            { score: 30, mentions: 1, calculated_at: '2026-03-03T00:00:00Z' },
          ],
        },
      },
    }
    const w = make()
    expect(w.find('[data-test=caption]').text()).toContain('daily, Mar 1, 2026 to Mar 3, 2026')
  })

  it('has a heading even when there is no data to show', () => {
    status.value = 'notFound'
    expect(make().find('h1').text()).toBe('Reactt')
    status.value = 'error'
    expect(make().find('h1').exists()).toBe(true)
  })
})

describe('trend detail page', () => {
  it('shows a placeholder, not an error, while loading or not started', () => {
    expect(make().find('[data-test=trend-header]').exists()).toBe(false)
    status.value = 'loading'
    expect(make().text()).not.toContain('No data')
  })

  it('suggests close names when the technology is not found', () => {
    status.value = 'notFound'
    const w = make()
    expect(w.text()).toContain('No data for')
    expect(w.find('[data-test=alternative]').text()).toBe('Did you mean React?')
  })

  it('offers a retry on errors', async () => {
    status.value = 'error'
    const w = make()
    await w.find('button.text-accent').trigger('click')
    expect(retry).toHaveBeenCalled()
  })

  it('renders the numbered sections, a caption and no pie chart', () => {
    status.value = 'ok'
    data.value = detail()
    const w = make()
    expect(w.findAll('section[id]').map((s) => s.attributes('id'))).toEqual([
      'score',
      'history',
      'sources',
      'posts',
      'related',
    ])
    expect(w.find('[data-test=caption]').text()).toContain('weekly')
    expect(w.html()).not.toContain('Source Breakdown')
    expect(w.html()).not.toContain('glass-card')
    expect(w.text()).not.toMatch(/has \d+ mentions across/)
  })

  it('shows rank only from the Trends list, and the TOC links to every section', () => {
    status.value = 'ok'
    data.value = detail()
    const w = make()
    expect(w.text()).toContain('Rank 1 of 2')
    expect(w.findAll('[data-test=toc-link]')).toHaveLength(5)
  })

  it('handles missing breakdown, history and lifecycle', () => {
    status.value = 'ok'
    data.value = { ...detail(), breakdown: null, history: [], lifecycle: {}, explanation: null }
    const w = make()
    expect(w.text()).toContain('No breakdown is available')
    expect(w.text()).toContain('Not enough history yet')
    expect(w.text()).not.toMatch(/undefined|NaN/)
  })

  it('sets one description from score, growth and phase and noindexes missing names', () => {
    status.value = 'ok'
    data.value = detail()
    make()
    const meta = seo.mock.calls[0]![0]
    expect(meta.description.value).toBe(
      'React: emergence score 80/100, +5% week over week, phase rising.',
    )
    status.value = 'notFound'
    expect(meta.robots.value).toBe('noindex')
  })
})
