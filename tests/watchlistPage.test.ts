import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { computed, ref, reactive, watch } from 'vue'

const toast = { show: vi.fn(), showWithAction: vi.fn(), error: vi.fn() }
const route = reactive<{ query: Record<string, string> }>({ query: {} })
const replace = vi.fn()
const allNames = ref(['React', 'Vue', 'Rust'])

vi.stubGlobal('useHead', vi.fn())
vi.stubGlobal('useToast', () => toast)
vi.stubGlobal('useRoute', () => route)
vi.stubGlobal('useRouter', () => ({ replace }))
vi.stubGlobal('useTechNames', () => ({ names: allNames }))
vi.stubGlobal('useApiRequest', () => ({ data: ref({ trends: [{ name: 'Go' }, { name: 'Zig' }] }) }))
vi.stubGlobal('computed', computed)
vi.stubGlobal('ref', ref)
vi.stubGlobal('useId', () => 'id-1')
vi.stubGlobal('watch', watch)
vi.mock('../app/composables/useTrendDetails', () => ({
  useTrendDetails: () => ({
    entries: computed(() => ({})),
    retry: vi.fn(),
    retryAll: vi.fn(),
  }),
}))

import Page from '../app/pages/tools/watchlist.vue'
import PageHeader from '../app/components/PageHeader.vue'
import TechSearchInput from '../app/components/TechSearchInput.vue'
import EmptyState from '../app/components/EmptyState.vue'
import WatchlistTable from '../app/components/WatchlistTable.vue'
import { useWatchlist, resetWatchlistForTests } from '../app/composables/useWatchlist'

const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const ClientOnly = { template: '<div><slot /></div>' }
const make = () =>
  mount(Page, {
    global: {
      stubs: { NuxtLink, ClientOnly, TechIcon: true, SparkLine: true, SkeletonTable: true },
      components: { PageHeader, TechSearchInput, EmptyState, WatchlistTable },
    },
  })

beforeEach(() => {
  localStorage.clear()
  resetWatchlistForTests()
  route.query = {}
  Object.values(toast).forEach((f) => f.mockClear())
  replace.mockClear()
})

describe('watchlist page', () => {
  it('shows an empty state with suggestions that can be added', async () => {
    const w = make()
    expect(w.text()).toContain('Your watchlist is empty')
    await w.findAll('[data-test=suggested]')[0]!.trigger('click')
    expect(useWatchlist().list.value).toEqual(['Go'])
  })

  it('does not save a typed name that is not tracked', async () => {
    const w = make()
    const input = w.find('input')
    await input.setValue('reactt')
    await input.trigger('keydown', { key: 'Enter' })
    expect(useWatchlist().list.value).toEqual([])
    expect(w.find('[data-test=add-status]').text()).toContain('not a tracked technology')
  })

  it('saves an exact typed name using its canonical spelling', async () => {
    const w = make()
    const input = w.find('input')
    await input.setValue('react')
    await input.trigger('keydown', { key: 'Enter' })
    expect(useWatchlist().list.value).toEqual(['React'])
  })

  it('asks before importing a shared list, then adds it and clears the URL', async () => {
    route.query = { names: 'React,Vue' }
    const w = make()
    expect(w.find('[data-test=import]').text()).toContain('Import 2 technologies')
    expect(useWatchlist().list.value).toEqual([])
    await w.find('[data-test=import-add]').trigger('click')
    expect(useWatchlist().list.value).toEqual(['React', 'Vue'])
    expect(replace).toHaveBeenCalledWith({ query: {} })
  })

  it('dismissing an import leaves the list alone', async () => {
    route.query = { names: 'React' }
    const w = make()
    await w.find('[data-test=import-dismiss]').trigger('click')
    await flushPromises()
    expect(useWatchlist().list.value).toEqual([])
    expect(w.find('[data-test=import]').exists()).toBe(false)
  })

  it('removes with an undo toast', async () => {
    const wl = useWatchlist()
    wl.add('React')
    wl.add('Vue')
    const w = make()
    await w.findAll('[data-test=remove]')[0]!.trigger('click')
    expect(toast.showWithAction).toHaveBeenCalled()
    const [msg, action] = toast.showWithAction.mock.calls[0]!
    expect(msg).toMatch(/^Removed /)
    action.handler()
    expect(useWatchlist().list.value).toHaveLength(2)
  })
})
