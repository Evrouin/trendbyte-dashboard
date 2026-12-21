import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed, ref, watch } from 'vue'

const state = vi.hoisted(() => ({
  status: { value: 'idle' } as { value: string },
  data: { value: null } as { value: unknown },
}))
const nameRef = ref('')
const allNames = ref(['React', 'React Native', 'Vue', 'Rust'])

vi.stubGlobal('useHead', vi.fn())
vi.stubGlobal('useTechNames', () => ({ names: allNames }))
vi.stubGlobal('useApiRequest', () => ({ data: ref({ trends: [{ name: 'Go' }, { name: 'Zig' }] }) }))
vi.stubGlobal('computed', computed)
vi.stubGlobal('ref', ref)
vi.stubGlobal('watch', watch)
vi.stubGlobal('useId', () => 'id-1')

vi.mock('../app/composables/useQueryState', () => ({
  useQueryState: () => nameRef,
  queryString: () => ({}),
}))
const status = ref('idle')
const data = ref<unknown>(null)
const retry = vi.fn()
vi.mock('../app/composables/useTrendDetail', () => ({
  useTrendDetail: () => ({ data, status, error: ref({ message: 'Server error' }), retry }),
}))

import Page from '../app/pages/tools/lookup.vue'
import PageHeader from '../app/components/PageHeader.vue'
import TechSearchInput from '../app/components/TechSearchInput.vue'
import EmptyState from '../app/components/EmptyState.vue'

const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const make = () =>
  mount(Page, {
    global: {
      stubs: {
        NuxtLink,
        TechBrief: { template: '<div data-test="brief">brief</div>' },
        SkeletonCard: true,
      },
      components: { PageHeader, TechSearchInput, EmptyState },
    },
  })

beforeEach(() => {
  nameRef.value = ''
  status.value = 'idle'
  data.value = null
  retry.mockClear()
})

describe('lookup page', () => {
  it('offers current top trends to try when empty', async () => {
    const w = make()
    expect(w.text()).toContain('Search for a technology')
    const tries = w.findAll('[data-test=try]')
    expect(tries.map((t) => t.text())).toEqual(['Go', 'Zig'])
    await tries[0]!.trigger('click')
    expect(nameRef.value).toBe('Go')
  })

  it('keeps the result on screen while the user types a new query', async () => {
    nameRef.value = 'React'
    status.value = 'ok'
    data.value = { trend: { name: 'React' } }
    const w = make()
    expect(w.find('[data-test=brief]').exists()).toBe(true)
    await w.find('input').setValue('Vu')
    expect(w.find('[data-test=brief]').exists()).toBe(true)
    expect(nameRef.value).toBe('React')
  })

  it('starts a lookup when a suggestion is chosen or Enter is pressed', async () => {
    const w = make()
    const input = w.find('input')
    await input.setValue('vue')
    await input.trigger('keydown', { key: 'Enter' })
    expect(nameRef.value).toBe('Vue')
  })

  it('suggests close names when a name is not found', async () => {
    nameRef.value = 'Reactt'
    status.value = 'notFound'
    const w = make()
    expect(w.text()).toContain('No data for')
    const alts = w.findAll('[data-test=alternative]').map((a) => a.text())
    expect(alts[0]).toBe('React')
    await w.findAll('[data-test=alternative]')[0]!.trigger('click')
    expect(nameRef.value).toBe('React')
  })

  it('offers a retry on errors', async () => {
    nameRef.value = 'React'
    status.value = 'error'
    const w = make()
    expect(w.text()).toContain('Could not load this technology')
    await w.find('button.text-accent').trigger('click')
    expect(retry).toHaveBeenCalled()
  })

  it('shows the placeholder, not the empty prompt, while a chosen name has not started loading', () => {
    nameRef.value = 'React'
    status.value = 'idle'
    const w = make()
    expect(w.text()).not.toContain('Search for a technology')
  })

  it('has no client-side lifecycle derivation', () => {
    expect(JSON.stringify(Page)).not.toContain('growth_pct > 10')
  })
})
