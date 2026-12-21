import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed, ref, watch, onMounted, onBeforeUnmount, reactive } from 'vue'

const { q, days, sort, dir, trends } = vi.hoisted(() => ({
  q: { value: '' },
  days: { value: '7' },
  sort: { value: 'score' },
  dir: { value: 'desc' },
  trends: { value: [] as unknown[] },
}))

vi.stubGlobal('useHead', vi.fn())
vi.stubGlobal('useFreshnessLabel', () => computed(() => 'Updated 3 hours ago'))
vi.stubGlobal('useApiRequest', (key: string) =>
  key === 'trends-list'
    ? {
        data: computed(() => ({ trends: trends.value as never })),
        error: ref(null),
        loading: ref(false),
        refreshing: ref(false),
        retry: vi.fn(),
      }
    : { data: ref({ total_trends: 553 }) },
)
Object.entries({ computed, ref, watch, onMounted, onBeforeUnmount }).forEach(([k, v]) =>
  vi.stubGlobal(k, v),
)
vi.mock('../app/composables/useQueryState', async (orig) => {
  const real = await orig<typeof import('../app/composables/useQueryState')>()
  const { ref: vueRef } = await import('vue')
  const map: Record<string, { value: unknown }> = { q, days, sort, dir }
  // Each page gets a real ref seeded from the shared test state, written back on change.
  return {
    ...real,
    useQueryState: (k: string) => {
      const r = vueRef(map[k]!.value)
      Object.defineProperty(map[k]!, 'value', {
        get: () => r.value,
        set: (v) => (r.value = v),
        configurable: true,
      })
      return r
    },
  }
})

import Page from '../app/pages/trends/index.vue'
import PageHeader from '../app/components/PageHeader.vue'
import SegmentedControl from '../app/components/SegmentedControl.vue'
import DataTable from '../app/components/DataTable.vue'
import EmptyState from '../app/components/EmptyState.vue'
import Delta from '../app/components/Delta.vue'

const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const LoadingRegion = {
  props: ['loading', 'refreshing', 'error', 'empty', 'emptyMessage'],
  template: '<div><slot /></div>',
}
const t = (name: string, score: number, growth_pct = 0, mentions = 10) => ({
  name,
  score,
  growth_pct,
  mentions,
  sources: ['hackernews', 'reddit'],
})
const make = () =>
  mount(Page, {
    global: {
      stubs: { NuxtLink, TechIcon: true, SkeletonTable: true, LoadingRegion },
      components: { PageHeader, SegmentedControl, DataTable, EmptyState, Delta },
    },
  })
const names = (w: ReturnType<typeof make>) =>
  w.findAll('[data-test=row]').map((r) => r.find('a').text())

beforeEach(() => {
  q.value = ''
  days.value = '7'
  sort.value = 'score'
  dir.value = 'desc'
  trends.value = [t('Vue', 40, -5), t('React', 80, 20), t('Rust', 60, 120)]
})

describe('trends list page', () => {
  it('ranks by score and shows the caption and counts', () => {
    const w = make()
    expect(names(w)).toEqual(['React', 'Rust', 'Vue'])
    expect(w.findAll('[data-test=row]')[0]!.text()).toContain('1')
    expect(w.find('caption').text()).toContain('Rank is by score among the 3 loaded')
    expect(w.find('[data-test=showing]').text()).toBe(
      'Showing 3 technologies with a score in the last 7 days',
    )
    expect(w.text()).toContain('Updated 3 hours ago')
  })

  it('keeps the score rank when sorted by another column', async () => {
    sort.value = 'growth_pct'
    const w = make()
    expect(names(w)).toEqual(['Rust', 'React', 'Vue'])
    expect(w.findAll('[data-test=row]')[0]!.findAll('td')[0]!.text()).toBe('2')
  })

  it('filters with the search box and offers to clear it', async () => {
    const w = make()
    await w.find('input').setValue('rust')
    expect(q.value).toBe('rust')
    expect(names(w)).toEqual(['Rust'])
    q.value = 'zzz'
    const empty = make()
    expect(empty.text()).toContain('No technologies match your search')
    await empty.find('button.text-accent').trigger('click')
    expect(q.value).toBe('')
  })

  it('has a visible label, real sort buttons and a window control', () => {
    const w = make()
    expect(w.find('label[for=trend-search]').text()).toBe('Search technologies')
    expect(w.findAll('th button').length).toBeGreaterThanOrEqual(3)
    expect(w.find('[role=group][aria-label="Time window"]').exists()).toBe(true)
    expect(w.find('#trend-sort').exists()).toBe(true)
    expect(w.find('#trend-dir').exists()).toBe(true)
  })

  it('has no glass cards, medals or duplicate mobile layout', () => {
    const html = make().html()
    expect(html).not.toContain('glass-card')
    expect(html).not.toContain('yellow-500')
    expect(make().findAll('table')).toHaveLength(1)
  })

  it('does not offer more when fewer than the limit loaded', () => {
    expect(make().find('[data-test=more]').exists()).toBe(false)
    trends.value = Array.from({ length: 30 }, (_, i) => t(`T${i}`, i))
    expect(make().find('[data-test=more]').text()).toBe('Show 30 more')
  })
})
