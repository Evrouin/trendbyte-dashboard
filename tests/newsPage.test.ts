import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { computed, ref, watch } from 'vue'

const news = vi.hoisted(() => ({ items: [] as unknown[], calls: [] as unknown[] }))
const stats = { active_sources: ['reddit', 'hackernews'] }

vi.stubGlobal('useHead', vi.fn())
vi.stubGlobal('computed', computed)
vi.stubGlobal('ref', ref)
vi.stubGlobal('watch', watch)
vi.stubGlobal('onMounted', (fn: () => void) => fn())
vi.mock('../app/stores/trends', () => ({
  trendsKeys: { news: (p: unknown) => JSON.stringify(p) },
  useTrendsStore: () => ({
    stats,
    errorFor: () => null,
    fetchStats: vi.fn(),
    fetchNews: async (p: unknown) => {
      news.calls.push(p)
    },
    getNews: () => news.items,
  }),
}))

import Page from '../app/pages/news.vue'
import PageHeader from '../app/components/PageHeader.vue'
import EmptyState from '../app/components/EmptyState.vue'
import NewsList from '../app/components/NewsList.vue'
import DateRangePicker from '../app/components/DateRangePicker.vue'

const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const LoadingRegion = {
  props: ['loading', 'refreshing', 'error', 'empty'],
  template: '<div><slot /></div>',
}
const mk = (i: number, over: Record<string, unknown> = {}) => ({
  source: 'reddit',
  name: 'React',
  url: `https://x.test/${i}`,
  description: `Post ${i}`,
  stars: i,
  collected_at: '2026-03-10T09:00:00Z',
  ...over,
})
const make = () =>
  mount(Page, {
    global: {
      stubs: { NuxtLink, TechIcon: true, SkeletonTable: true, LoadingRegion },
      components: { PageHeader, EmptyState, NewsList, DateRangePicker },
    },
  })

beforeEach(() => {
  news.items = [mk(1), mk(2, { name: 'Vue', description: 'About Vue' })]
  news.calls = []
})

describe('news page', () => {
  it('has one source control at every size, with a visible label', async () => {
    const w = make()
    await flushPromises()
    expect(w.findAll('select')).toHaveLength(1)
    expect(w.find('label[for=news-source]').text()).toBe('Source')
    expect(w.find('[data-test=source]').text()).toContain('hackernews')
    expect(w.text()).toContain('Posts collected from 2 sources')
  })

  it('labels the search honestly and filters the loaded items', async () => {
    const w = make()
    await flushPromises()
    expect(w.find('label[for=news-search]').text()).toBe('Search loaded items')
    await w.find('#news-search').setValue('vue')
    expect(w.findAll('[data-test=item]')).toHaveLength(1)
  })

  it('says when search only covers the loaded items and more exist', async () => {
    news.items = Array.from({ length: 30 }, (_, i) => mk(i))
    const w = make()
    await flushPromises()
    expect(w.find('[data-test=search-note]').exists()).toBe(false)
    await w.find('#news-search').setValue('post')
    expect(w.find('[data-test=search-note]').text()).toContain(
      'Searching the 30 items loaded so far',
    )
  })

  it('loads more with a count and announces the result', async () => {
    news.items = Array.from({ length: 30 }, (_, i) => mk(i))
    const w = make()
    await flushPromises()
    expect(w.find('[data-test=more]').text()).toBe('Show 30 more (30 loaded)')
    news.items = Array.from({ length: 60 }, (_, i) => mk(i))
    await w.find('[data-test=more]').trigger('click')
    await flushPromises()
    expect(w.find('[data-test=announce]').text()).toBe('30 more items loaded, 60 in total.')
    expect(news.calls.at(-1)).toMatchObject({ limit: 60 })
  })

  it('changing the source reloads from the first page', async () => {
    const w = make()
    await flushPromises()
    await w.find('[data-test=source]').setValue('reddit')
    await flushPromises()
    expect(news.calls.at(-1)).toMatchObject({ limit: 30, source: 'reddit' })
  })

  it('names the active filters when nothing matches', async () => {
    news.items = []
    const w = make()
    await flushPromises()
    await w.find('[data-test=source]').setValue('reddit')
    await flushPromises()
    expect(w.text()).toContain('No items from reddit in this period')
  })

  it('has no glass cards or per-item cards', async () => {
    const w = make()
    await flushPromises()
    expect(w.html()).not.toContain('glass-card')
  })
})
