import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { computed, ref, watch, reactive, onBeforeUnmount } from 'vue'

const news = vi.hoisted(() => ({
  items: [] as unknown[],
  calls: [] as unknown[],
  gate: undefined as undefined | ((p: unknown) => Promise<void>),
}))
const stats = { active_sources: ['reddit', 'hackernews'] }
const failing = vi.hoisted(() => ({ on: false }))

vi.stubGlobal('useHead', vi.fn())
vi.stubGlobal('computed', computed)
vi.stubGlobal('ref', ref)
vi.stubGlobal('watch', watch)
vi.stubGlobal('onBeforeUnmount', onBeforeUnmount)
const route = reactive({ query: {} as Record<string, string>, hash: '' })
const replace = vi.fn()
vi.stubGlobal('useRoute', () => route)
vi.stubGlobal('useRouter', () => ({ replace }))
vi.stubGlobal('onMounted', (fn: () => void) => fn())
vi.mock('../app/stores/trends', () => ({
  trendsKeys: { news: (p: unknown) => JSON.stringify(p) },
  useTrendsStore: () => ({
    stats,
    errorFor: () => (failing.on ? { message: 'down', retryable: true } : null),
    fetchStats: vi.fn(),
    fetchNews: async (p: unknown) => {
      news.calls.push(p)
      await news.gate?.(p)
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
  template: '<div><p v-if="error && empty" data-test="region-error">error</p><slot v-else /></div>',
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
  news.gate = undefined
  failing.on = false
  route.query = {}
  vi.useRealTimers()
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

  it('labels the search and sends it to the API after a pause', async () => {
    vi.useFakeTimers()
    const w = make()
    await vi.advanceTimersByTimeAsync(0)
    expect(w.find('label[for=news-search]').text()).toBe('Search news')
    news.items = [mk(2, { name: 'Vue', description: 'About Vue' })]
    await w.find('#news-search').setValue('vue')
    expect(news.calls).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(300)
    expect(news.calls).toHaveLength(2)
    expect(news.calls.at(-1)).toMatchObject({ q: 'vue', limit: 30 })
    expect(w.findAll('[data-test=item]')).toHaveLength(1)
    expect(w.text()).not.toContain('loaded so far')
  })

  it('sends one request for fast typing, with the final text', async () => {
    vi.useFakeTimers()
    const w = make()
    await vi.advanceTimersByTimeAsync(0)
    for (const t of ['v', 'vu', 'vue', 'vue ', 'vue r']) await w.find('#news-search').setValue(t)
    await vi.advanceTimersByTimeAsync(300)
    expect(news.calls).toHaveLength(2)
    expect(news.calls.at(-1)).toMatchObject({ q: 'vue r' })
  })

  it('sends no q for fewer than two characters', async () => {
    vi.useFakeTimers()
    const w = make()
    await vi.advanceTimersByTimeAsync(0)
    await w.find('#news-search').setValue(' v ')
    await vi.advanceTimersByTimeAsync(300)
    expect(news.calls).toHaveLength(1)
    expect(news.calls.at(-1)).not.toHaveProperty('q')
  })

  it('combines q with source and dates, and starts again from one page', async () => {
    vi.useFakeTimers()
    news.items = Array.from({ length: 30 }, (_, i) => mk(i, { name: 'Vue' }))
    const w = make()
    await vi.advanceTimersByTimeAsync(0)
    await w.find('[data-test=more]').trigger('click')
    await vi.advanceTimersByTimeAsync(0)
    expect(news.calls.at(-1)).toMatchObject({ limit: 60 })
    await w.find('[data-test=source]').setValue('reddit')
    await vi.advanceTimersByTimeAsync(0)
    await w.find('#news-search').setValue('vue')
    await vi.advanceTimersByTimeAsync(300)
    expect(news.calls.at(-1)).toMatchObject({ q: 'vue', source: 'reddit', limit: 30 })
    expect(news.calls.at(-1)).toHaveProperty('from_date')
    expect(news.calls.at(-1)).toHaveProperty('to_date')
  })

  it('does not let a slow earlier response replace a newer one', async () => {
    vi.useFakeTimers()
    const release: Array<() => void> = []
    const w = make()
    await vi.advanceTimersByTimeAsync(0)
    news.gate = (p) =>
      new Promise<void>((res) =>
        release.push(() => {
          if ((p as { q?: string }).q === 'vue') news.items = [mk(2, { name: 'Vue' })]
          else news.items = [mk(3, { name: 'Vuex' }), mk(4, { name: 'Vuex' })]
          res()
        }),
      )
    await w.find('#news-search').setValue('vu')
    await vi.advanceTimersByTimeAsync(300)
    await w.find('#news-search').setValue('vue')
    await vi.advanceTimersByTimeAsync(300)
    release[1]!()
    await vi.advanceTimersByTimeAsync(0)
    release[0]!()
    await vi.advanceTimersByTimeAsync(0)
    expect(w.findAll('[data-test=item]')).toHaveLength(1)
  })

  it('shows the search in the count and the empty state, and announces the result', async () => {
    vi.useFakeTimers()
    const w = make()
    await vi.advanceTimersByTimeAsync(0)
    news.items = [mk(2, { name: 'Vue' })]
    await w.find('#news-search').setValue('vue')
    await vi.advanceTimersByTimeAsync(300)
    expect(w.text()).toContain('1 item matching “vue”')
    expect(w.find('[data-test=announce]').text()).toBe('1 result for vue.')
    news.items = []
    await w.find('#news-search').setValue('zzz')
    await vi.advanceTimersByTimeAsync(300)
    expect(w.text()).toContain('No items matching “zzz” in this period')
    expect(w.find('[data-test=announce]').text()).toBe('No results for zzz.')
  })

  it('still hides non-matching posts when the API ignores q', async () => {
    vi.useFakeTimers()
    const w = make()
    await vi.advanceTimersByTimeAsync(0)
    await w.find('#news-search').setValue('vue')
    await vi.advanceTimersByTimeAsync(300)
    expect(w.findAll('[data-test=item]')).toHaveLength(1)
  })

  it('clears the search at once and reloads without q', async () => {
    vi.useFakeTimers()
    const w = make()
    await vi.advanceTimersByTimeAsync(0)
    news.items = []
    await w.find('#news-search').setValue('zzz')
    await vi.advanceTimersByTimeAsync(300)
    await w.find('button.text-accent').trigger('click')
    await vi.advanceTimersByTimeAsync(0)
    expect(news.calls.at(-1)).not.toHaveProperty('q')
    expect((w.find('#news-search').element as HTMLInputElement).value).toBe('')
  })

  it('reads the search from the URL on load', async () => {
    route.query = { q: 'vue' }
    make()
    await flushPromises()
    expect(news.calls[0]).toMatchObject({ q: 'vue' })
  })

  it('stops at 200 posts and says so', async () => {
    news.items = Array.from({ length: 180 }, (_, i) => mk(i))
    const w = make()
    await flushPromises()
    news.items = Array.from({ length: 200 }, (_, i) => mk(i))
    // Reach the last page: 30 -> 200 in steps, then the button goes away.
    for (let i = 0; i < 6; i++) {
      if (!w.find('[data-test=more]').exists()) break
      await w.find('[data-test=more]').trigger('click')
      await flushPromises()
    }
    expect(Math.max(...news.calls.map((c) => (c as { limit: number }).limit))).toBe(200)
    expect(w.find('[data-test=more]').exists()).toBe(false)
    expect(w.find('[data-test=cap-note]').text()).toContain('newest 200')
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

  it('shows the error state, not a stale refresh, when the first load fails', async () => {
    failing.on = true
    const w = make()
    await flushPromises()
    expect(w.find('[data-test=region-error]').exists()).toBe(true)
    expect(w.text()).not.toContain('No items in this period')
  })

  it('clears the items of the old filter when a new filter fails to load', async () => {
    const w = make()
    await flushPromises()
    expect(w.findAll('[data-test=item]').length).toBeGreaterThan(0)
    failing.on = true
    await w.find('[data-test=source]').setValue('reddit')
    await flushPromises()
    expect(w.findAll('[data-test=item]')).toHaveLength(0)
    expect(w.find('[data-test=region-error]').exists()).toBe(true)
  })

  it('leaves out and does not count posts with an unusable date', async () => {
    news.items = [mk(1), mk(2, { collected_at: 'not a date' })]
    const w = make()
    await flushPromises()
    expect(w.findAll('[data-test=item]')).toHaveLength(1)
    expect(w.find('[data-test=meta]').text()).toContain('1 item')
  })

  it('does not let a failed Show more push the limit below one page', async () => {
    news.items = Array.from({ length: 30 }, (_, i) => mk(i))
    const w = make()
    await flushPromises()
    failing.on = true
    await w.find('[data-test=more]').trigger('click')
    await flushPromises()
    expect(news.calls.at(-1)).toMatchObject({ limit: 60 })
    await w.find('[data-test=source]').setValue('reddit')
    await flushPromises()
    expect(news.calls.at(-1)).toMatchObject({ limit: 30 })
  })
})
