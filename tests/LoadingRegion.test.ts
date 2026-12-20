import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import LoadingRegion from '../app/components/LoadingRegion.vue'

const ErrorState = {
  props: ['message', 'retry'],
  emits: ['retry'],
  template:
    '<div data-test="error">{{ message }}<button @click="$emit(\'retry\')">r</button></div>',
}

const make = (props: Record<string, unknown>) =>
  mount(LoadingRegion, {
    props: props as any,
    slots: { skeleton: '<div data-test="skeleton" />', default: '<div data-test="content" />' },
    global: { stubs: { ErrorState } },
  })

const apiError = {
  kind: 'server',
  status: 500,
  message: 'boom',
  retryable: true,
  retryAfter: null,
} as const

describe('LoadingRegion', () => {
  it('shows the skeleton while loading', () => {
    const w = make({ loading: true })
    expect(w.find('[data-test=skeleton]').exists()).toBe(true)
    expect(w.find('[data-test=content]').exists()).toBe(false)
  })

  it('shows the error when failed with no data', () => {
    const w = make({ loading: false, error: apiError, empty: true })
    expect(w.find('[data-test=error]').text()).toContain('boom')
    expect(w.find('[data-test=skeleton]').exists()).toBe(false)
  })

  it('shows the empty state only after loading finished without error', () => {
    const w = make({ loading: false, empty: true, emptyMessage: 'No items' })
    expect(w.text()).toContain('No items')
    const loading = make({ loading: true, empty: true, emptyMessage: 'No items' })
    expect(loading.text()).not.toContain('No items')
  })

  it('shows content, dimmed while refreshing', () => {
    const w = make({ loading: false, refreshing: true })
    expect(w.find('[data-test=content]').exists()).toBe(true)
    expect(w.find('.opacity-60').exists()).toBe(true)
    expect(w.attributes('aria-busy')).toBe('true')
  })

  it('keeps content and shows a banner when a refetch fails', () => {
    const w = make({ loading: false, error: apiError, empty: false })
    expect(w.find('[data-test=content]').exists()).toBe(true)
    expect(w.find('[role=alert]').exists()).toBe(true)
  })

  it('emits retry from the error state', async () => {
    const w = make({ loading: false, error: apiError, empty: true })
    await w.find('button').trigger('click')
    expect(w.emitted('retry')).toHaveLength(1)
  })
})
