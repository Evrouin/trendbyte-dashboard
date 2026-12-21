import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed, ref, watch } from 'vue'
import { queryList, queryEnum } from '../app/composables/useQueryState'

const state = {
  t: ref<string[]>([]),
  range: ref('all'),
  view: ref('score'),
}
const entries = ref<Record<string, unknown>>({})
const loadingCount = ref(0)
const retry = vi.fn()
const toast = { show: vi.fn(), error: vi.fn() }

vi.stubGlobal('useHead', vi.fn())
vi.stubGlobal('useToast', () => toast)
vi.stubGlobal('useTechNames', () => ({ names: ref(['React', 'Vue', 'Rust']) }))
vi.stubGlobal('useApiRequest', () => ({ data: ref({ trends: [{ name: 'Go' }] }) }))
vi.stubGlobal('computed', computed)
vi.stubGlobal('ref', ref)
vi.stubGlobal('watch', watch)
vi.stubGlobal('useId', () => 'id-1')

vi.mock('../app/composables/useQueryState', async (orig) => {
  const real = await orig<typeof import('../app/composables/useQueryState')>()
  return { ...real, useQueryState: (key: string) => (state as never)[key === 't' ? 't' : key] }
})
vi.mock('../app/composables/useTrendDetails', () => ({
  useTrendDetails: () => ({ entries, retry, loadingCount }),
}))

import Page from '../app/pages/tools/compare.vue'
import PageHeader from '../app/components/PageHeader.vue'
import DocSection from '../app/components/DocSection.vue'
import EmptyState from '../app/components/EmptyState.vue'
import CompareSelection from '../app/components/CompareSelection.vue'
import CompareTable from '../app/components/CompareTable.vue'
import SegmentedControl from '../app/components/SegmentedControl.vue'
import TechSearchInput from '../app/components/TechSearchInput.vue'
import DataTable from '../app/components/DataTable.vue'
import Delta from '../app/components/Delta.vue'

const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const ClientOnly = { template: '<div><slot /></div>' }
const detail = (name: string, points: [string, number][]) => ({
  status: 'ok',
  error: null,
  data: {
    trend: { name, score: points.at(-1)![1], growth_pct: 5, mentions: 10, sources: ['a'] },
    history: points.map(([d, score]) => ({ calculated_at: d, score, mentions: 1 })),
    lifecycle: { phase: 'rising' },
  },
})
const make = () =>
  mount(Page, {
    global: {
      stubs: {
        NuxtLink,
        ClientOnly,
        TechIcon: true,
        ComparisonChart: {
          props: ['datasets'],
          template: '<div data-test="chart">{{ datasets.length }}</div>',
        },
        SkeletonChart: true,
      },
      components: {
        PageHeader,
        DocSection,
        EmptyState,
        CompareSelection,
        CompareTable,
        SegmentedControl,
        TechSearchInput,
        DataTable,
        Delta,
      },
    },
  })

beforeEach(() => {
  state.t.value = []
  state.range.value = 'all'
  state.view.value = 'score'
  entries.value = {}
  loadingCount.value = 0
  retry.mockClear()
})

describe('compare page', () => {
  it('asks for technologies when none are selected', () => {
    const w = make()
    expect(w.text()).toContain('Pick technologies to compare')
    expect(w.find('[data-test=chart]').exists()).toBe(false)
  })

  it('plots one line per technology that has history, and lists all of them in the table', () => {
    state.t.value = ['React', 'Vue']
    entries.value = {
      React: detail('React', [
        ['2026-03-01T00:00:00Z', 40],
        ['2026-03-05T00:00:00Z', 60],
      ]),
      Vue: { status: 'error', error: null, data: null },
    }
    const w = make()
    expect(w.find('[data-test=chart]').text()).toBe('1')
    expect(w.findAll('[data-test=row]')).toHaveLength(2)
    expect(w.find('[data-test=caption]').text()).toContain('of React')
  })

  it('does not drop a good series when another fails', () => {
    state.t.value = ['React', 'Broken']
    entries.value = {
      React: detail('React', [
        ['2026-03-01T00:00:00Z', 40],
        ['2026-03-05T00:00:00Z', 60],
      ]),
      Broken: { status: 'error', error: null, data: null },
    }
    expect(make().find('[data-test=chart]').exists()).toBe(true)
  })

  it('describes the indexed view in the caption', () => {
    state.t.value = ['React']
    state.view.value = 'index'
    entries.value = {
      React: detail('React', [
        ['2026-03-01T00:00:00Z', 40],
        ['2026-03-05T00:00:00Z', 60],
      ]),
    }
    expect(make().find('[data-test=caption]').text()).toContain('Indexed score')
  })

  it('caps URL lists at five and validates range and view values', () => {
    expect(queryList({ max: 5 }).parse('a,b,c,d,e,f,g')).toHaveLength(5)
    expect(queryEnum(['30', '90', 'all'] as const, 'all').parse('7')).toBe('all')
    expect(queryEnum(['score', 'index'] as const, 'score').parse('index')).toBe('index')
  })
})
