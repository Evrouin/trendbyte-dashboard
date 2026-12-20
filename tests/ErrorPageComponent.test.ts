import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'

vi.stubGlobal('computed', computed)
vi.stubGlobal('ref', ref)
vi.stubGlobal('onMounted', onMounted)
vi.stubGlobal('onBeforeUnmount', onBeforeUnmount)

import ErrorPage from '../app/components/ErrorPage.vue'

const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const make = (error: Record<string, unknown>) =>
  mount(ErrorPage, { props: { error }, global: { stubs: { NuxtLink } } })

describe('ErrorPage', () => {
  afterEach(() => vi.useRealTimers())

  it('renders 404 with a home action', async () => {
    const w = make({ statusCode: 404 })
    expect(w.text()).toContain('404')
    expect(w.text()).toContain('Page not found')
    await w.find('button').trigger('click')
    expect(w.emitted('home')).toBeTruthy()
  })

  it('renders 500 with a retry action', async () => {
    const w = make({ statusCode: 500 })
    expect(w.text()).toContain('Server error')
    await w.find('button').trigger('click')
    expect(w.emitted('retry')).toHaveLength(1)
  })

  it('disables retry on 429 until the countdown ends', async () => {
    vi.useFakeTimers()
    const w = make({ statusCode: 429, retryAfter: 5 })
    const button = w.find('button')
    expect(button.attributes('disabled')).toBeDefined()
    expect(button.text()).toContain('5s')
    await vi.advanceTimersByTimeAsync(5000)
    expect(w.find('button').attributes('disabled')).toBeUndefined()
    await w.find('button').trigger('click')
    expect(w.emitted('retry')).toHaveLength(1)
  })
})
