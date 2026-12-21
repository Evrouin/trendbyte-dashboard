import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { computed, defineComponent, h, onBeforeUnmount, onMounted, ref } from 'vue'
import StaleBanner from '../app/components/StaleBanner.vue'
import FreshnessIndicator from '../app/components/FreshnessIndicator.vue'

const data = ref<unknown>(null)
const refresh = vi.fn()
const useApiRequest = vi.fn((_key: string, _path: string) => ({ data, refresh }))

vi.stubGlobal('computed', computed)
vi.stubGlobal('onMounted', onMounted)
vi.stubGlobal('onBeforeUnmount', onBeforeUnmount)
vi.stubGlobal('useApiRequest', useApiRequest)

import { useStatus } from '../app/composables/useStatus'

const Host = defineComponent({
  setup() {
    const { status } = useStatus()
    return () =>
      h('div', [
        h(StaleBanner, { status: status.value }),
        h(FreshnessIndicator, { status: status.value }),
      ])
  },
})

beforeEach(() => {
  vi.useFakeTimers()
  data.value = null
  refresh.mockReset()
})
afterEach(() => vi.useRealTimers())

describe('useStatus', () => {
  it('requests /api/status under the "status" key', () => {
    mount(Host)
    expect(useApiRequest).toHaveBeenCalledWith('status', '/api/status')
  })

  it('renders nothing and does not throw when the request failed (no data)', async () => {
    const w = mount(Host)
    await flushPromises()
    expect(w.text()).toBe('')
  })

  it('refreshes every 5 minutes, swallows refresh failures and stops on unmount', async () => {
    refresh.mockRejectedValue(new Error('boom'))
    const w = mount(Host)
    await vi.advanceTimersByTimeAsync(5 * 60_000 - 1)
    expect(refresh).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(refresh).toHaveBeenCalledTimes(1)
    w.unmount()
    await vi.advanceTimersByTimeAsync(10 * 60_000)
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('never refreshes faster than every 60 s', async () => {
    const Fast = defineComponent({
      setup() {
        useStatus(1000)
        return () => h('div')
      },
    })
    mount(Fast)
    await vi.advanceTimersByTimeAsync(59_000)
    expect(refresh).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1000)
    expect(refresh).toHaveBeenCalledTimes(1)
  })
})
