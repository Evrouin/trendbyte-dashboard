import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { computed, ref, onBeforeUnmount } from 'vue'

const content = vi.hoisted(() => ({
  daily: { value: null as unknown },
  weekly: { value: null as unknown },
  monthly: { value: null as unknown },
  weeklyError: { value: null as unknown },
}))
const record = ref<unknown>(null)
const toast = { show: vi.fn(), error: vi.fn() }

vi.stubGlobal('useHead', vi.fn())
vi.stubGlobal('useToast', () => ({ show: toast.show, error: toast.error }))
vi.stubGlobal('computed', computed)
vi.stubGlobal('onMounted', (fn: () => void) => fn())
vi.stubGlobal('onBeforeUnmount', onBeforeUnmount)
vi.stubGlobal('useApiRequest', (key: string) => {
  const map: Record<string, unknown> = {
    'home-daily': content.daily,
    'home-weekly': content.weekly,
    'home-monthly': content.monthly,
    'track-record': record,
  }
  return {
    data: computed(() => (map[key] as { value: unknown }).value),
    loading: ref(false),
    refreshing: ref(false),
    error: computed(() => (key === 'home-weekly' ? content.weeklyError.value : null)),
    retry: vi.fn(),
  }
})
vi.mock('../app/stores/trends', () => ({
  trendsKeys: { predictions: () => 'p', stats: () => 's', trends: () => 't', news: () => 'n' },
  useTrendsStore: () => ({
    stats: {
      total_mentions: 123456,
      total_trends: 73,
      total_predictions: 20,
      active_sources: ['a', 'b', 'c'],
      last_run: '2026-03-10T10:00:00Z',
    },
    getTrends: () => [
      { name: 'React', score: 80, growth_pct: 20, mentions: 500, sources: ['hn', 'reddit'] },
      { name: 'Vue', score: 40, growth_pct: -5, mentions: 90, sources: ['hn'] },
    ],
    getPredictions: () => [
      {
        name: 'Bun',
        confidence: 0.3,
        confidence_label: 'high',
        source: 'model',
        model_version: 'trend:v2',
        reasons: [],
        signals: ['model'],
        url: '',
        predicted_at: '2026-03-09T00:00:00Z',
        rank: 1,
      },
    ],
    getPredictionsMeta: () => ({ base_rate: 0.1, as_of: '2026-03-10T00:00:00Z' }),
    errorFor: () => null,
    isLoading: () => false,
    fetchStats: vi.fn(),
    fetchTrends: vi.fn(),
    fetchPredictions: vi.fn(),
  }),
}))

import Page from '../app/pages/index.vue'
import PageHeader from '../app/components/PageHeader.vue'
import DocSection from '../app/components/DocSection.vue'
import DataTable from '../app/components/DataTable.vue'
import PredictionsTable from '../app/components/PredictionsTable.vue'
import Stat from '../app/components/Stat.vue'
import StatStrip from '../app/components/StatStrip.vue'
import Delta from '../app/components/Delta.vue'

const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const LoadingRegion = {
  props: ['loading', 'refreshing', 'error', 'empty', 'emptyMessage'],
  template:
    '<div><p v-if="error" data-test="region-error">error</p><slot v-else-if="!empty" /><p v-else data-test="region-empty">{{ emptyMessage }}</p></div>',
}
const make = () =>
  mount(Page, {
    global: {
      stubs: {
        NuxtLink,
        TechIcon: true,
        LoadingRegion,
        Skeleton: true,
        SkeletonCard: true,
        SkeletonTable: true,
        SkeletonList: true,
      },
      components: { PageHeader, DocSection, DataTable, PredictionsTable, Stat, StatStrip, Delta },
    },
  })

beforeEach(() => {
  content.daily.value = {
    headline: 'DeepSeek is surging',
    trend_name: 'DeepSeek',
    stat: { value: '882%', label: 'growth this week', delta: 12 },
    takeaway: 'Mentions rose on four sources.',
    source_badge: 'Hacker News',
  }
  content.weekly.value = {
    most_discussed: { name: 'Python', mentions: 1234 },
    rising_tool: { name: 'Bun', growth_pct: 200 },
    faded: {},
    community_vibe: { top_positive: 'Rust', average_sentiment: 0 },
  }
  content.monthly.value = {
    big_mover: { name: 'Zig', rank_change: 3 },
    under_radar: {},
    sustained_hype: [{ name: 'Go' }],
  }
  content.weeklyError.value = null
  record.value = {
    models: [{ model_version: 'trend:v2', hits: 9, resolved: 40, precision: 0.225 }],
  }
})

describe('overview page', () => {
  it('matches the nav label and shows where the data stops', async () => {
    const w = make()
    await flushPromises()
    expect(w.find('h1').text()).toBe('Overview')
    expect(w.find('[data-test=meta]').text()).toBe(
      'Data through Mar 10, 2026 UTC · 73 technologies · 3 sources',
    )
    expect(w.text()).not.toMatch(/Updated \d/)
  })

  it('labels the facts with their period and has no count-up or tooltip tiles', async () => {
    const w = make()
    await flushPromises()
    const facts = w.find('[data-test=facts]').text()
    expect(facts).toContain('Mentions collected')
    expect(facts).toContain('123,456')
    expect(facts).toContain('All time')
    expect(w.html()).not.toContain('data-tooltip')
  })

  it('shows today as a callout without a delta pill', async () => {
    const w = make()
    await flushPromises()
    const today = w.find('[data-test=today]')
    expect(today.text()).toContain('DeepSeek is surging')
    expect(today.find('a').attributes('href')).toBe('/trends/deepseek')
    expect(today.text()).not.toContain('Score 12')
  })

  it('lists the top trends in one table with an inline score bar', async () => {
    const w = make()
    await flushPromises()
    const rows = w.findAll('table')[0]!.findAll('[data-test=row]')
    expect(rows.map((r) => r.find('a').text())).toEqual(['React', 'Vue'])
    expect(w.html()).not.toContain('canvas')
  })

  it('puts the model record next to the rising stars', async () => {
    const w = make()
    await flushPromises()
    expect(w.find('[data-test=evidence]').text()).toContain('9 of 40 resolved')
  })

  it('says so when the rising stars model has no resolved predictions', async () => {
    record.value = {
      models: [{ model_version: 'rule:old', hits: 3, resolved: 20, precision: 0.15 }],
    }
    const w = make()
    await flushPromises()
    expect(w.find('[data-test=evidence]').text()).toContain('no predictions have resolved yet')
    expect(w.find('[data-test=evidence]').text()).not.toContain('3 of 20')
  })

  it('omits empty highlights instead of showing placeholder cards', async () => {
    const w = make()
    await flushPromises()
    const weekly = w.find('[data-test=weekly]').text()
    expect(weekly).toContain('Most discussed')
    expect(weekly).not.toContain('Fading')
    expect(weekly).toContain('Neutral (0.00)')
    expect(weekly).toContain('Most positive about')
    expect(w.text()).not.toMatch(/None this week|None detected/)
    expect(w.find('[data-test=monthly]').text()).toContain('+3 ranks')
  })

  it('keeps sections independent: one failing section does not hide the rest', async () => {
    content.weeklyError.value = { message: 'x' }
    const w = make()
    await flushPromises()
    expect(w.findAll('[data-test=region-error]')).toHaveLength(1)
    expect(w.find('[data-test=today]').exists()).toBe(true)
    expect(w.findAll('table').length).toBeGreaterThanOrEqual(2)
  })

  it('uses no glass cards, medals or gradients', async () => {
    const w = make()
    await flushPromises()
    const html = w.html()
    expect(html).not.toContain('glass-card')
    expect(html).not.toMatch(/yellow-500|gray-300|orange-400|from-red-500/)
  })
})
