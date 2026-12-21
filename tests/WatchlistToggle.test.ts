import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

const show = vi.fn()
const showWithAction = vi.fn()
vi.stubGlobal('useToast', () => ({ show, showWithAction }))
vi.stubGlobal('ref', ref)

import WatchlistToggle from '../app/components/WatchlistToggle.vue'
import { useWatchlist, resetWatchlistForTests } from '../app/composables/useWatchlist'

beforeEach(() => {
  localStorage.clear()
  resetWatchlistForTests()
  show.mockClear()
  showWithAction.mockClear()
})

describe('WatchlistToggle', () => {
  it('adds a technology and says so', async () => {
    const w = mount(WatchlistToggle, { props: { name: 'React' } })
    await w.vm.$nextTick()
    expect(w.attributes('aria-pressed')).toBe('false')
    expect(w.text()).toBe('Add to watchlist')
    await w.trigger('click')
    expect(useWatchlist().has('React')).toBe(true)
    expect(show).toHaveBeenCalledWith('Added React')
    expect(w.text()).toBe('On your watchlist')
    expect(w.attributes('aria-pressed')).toBe('true')
  })

  it('removes with an undo action that restores the position', async () => {
    const wl = useWatchlist()
    ;['A', 'React', 'B'].forEach(wl.add)
    const w = mount(WatchlistToggle, { props: { name: 'React' } })
    await w.vm.$nextTick()
    await w.trigger('click')
    expect(wl.has('React')).toBe(false)
    const [message, action] = showWithAction.mock.calls[0]!
    expect(message).toBe('Removed React')
    action.handler()
    expect(wl.list.value).toEqual(['A', 'React', 'B'])
  })
})
