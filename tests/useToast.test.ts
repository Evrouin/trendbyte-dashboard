import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref } from 'vue'

const state: Record<string, any> = {}
vi.stubGlobal('useState', (key: string, init: () => unknown) => (state[key] ??= ref(init())))

import { useToast } from '../app/composables/useToast'

describe('useToast', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    Object.keys(state).forEach((k) => delete state[k])
  })
  afterEach(() => vi.useRealTimers())

  it('hides after the duration', () => {
    const { show, message } = useToast()
    show('hi', 1000)
    expect(message.value).toBe('hi')
    vi.advanceTimersByTime(1001)
    expect(message.value).toBeNull()
  })

  it('a new toast resets the previous timer', () => {
    const { show, message } = useToast()
    show('first', 1000)
    vi.advanceTimersByTime(800)
    show('second', 1000)
    vi.advanceTimersByTime(800) // 1600ms since first, would have cleared it without the reset
    expect(message.value).toBe('second')
    vi.advanceTimersByTime(300)
    expect(message.value).toBeNull()
  })

  it('supports an error variant', () => {
    const { error, variant } = useToast()
    error('boom')
    expect(variant.value).toBe('error')
  })

  it('shows an action and clears it with the message', () => {
    const { showWithAction, action, message, dismiss } = useToast()
    const handler = vi.fn()
    showWithAction('Removed X', { label: 'Undo', handler }, 1000)
    expect(action.value?.label).toBe('Undo')
    action.value?.handler()
    expect(handler).toHaveBeenCalled()
    dismiss()
    expect(message.value).toBeNull()
    expect(action.value).toBeNull()
  })

  it('a plain toast after an action toast has no action', () => {
    const { showWithAction, show, action } = useToast()
    showWithAction('Removed X', { label: 'Undo', handler: () => {} })
    show('hi')
    expect(action.value).toBeNull()
  })
})
