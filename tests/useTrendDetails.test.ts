import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, nextTick } from 'vue'

const apiRequest = vi.hoisted(() => vi.fn())
vi.mock('../app/utils/apiRequest', () => ({ apiRequest }))
vi.mock('../app/composables/useApiSlow', () => ({ useApiSlow: () => ({ hooks: {} }) }))

import { useTrendDetails, resetTrendDetailCacheForTests } from '../app/composables/useTrendDetails'

const detail = (name: string) => ({ trend: { name }, history: [], lifecycle: {} })
const deferred = () => {
  let resolve!: (v: unknown) => void
  let reject!: (e: unknown) => void
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}
const settle = async () => {
  for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r))
}

beforeEach(() => {
  apiRequest.mockReset()
  resetTrendDetailCacheForTests()
})

describe('useTrendDetails', () => {
  it('loads every name and keeps successes when one fails', async () => {
    apiRequest.mockImplementation(async (url: string) => {
      if (url.endsWith('/broken')) throw Object.assign(new Error('x'), { status: 503 })
      if (url.endsWith('/ghost')) throw Object.assign(new Error('x'), { status: 404 })
      return detail(url.split('/').pop()!)
    })
    const d = useTrendDetails(ref(['React', 'broken', 'ghost']))
    await settle()
    expect(d.entries.value.React!.status).toBe('ok')
    expect(d.entries.value.broken!.status).toBe('error')
    expect(d.entries.value.ghost!.status).toBe('notFound')
    expect(d.okCount.value).toBe(1)
    expect(d.failedCount.value).toBe(2)
  })

  it('never has more requests in flight than the concurrency limit', async () => {
    let inFlight = 0
    let peak = 0
    apiRequest.mockImplementation(async (url: string) => {
      inFlight++
      peak = Math.max(peak, inFlight)
      await new Promise((r) => setTimeout(r, 5))
      inFlight--
      return detail(url)
    })
    useTrendDetails(ref(['a', 'b', 'c', 'd', 'e', 'f']), { concurrency: 2 })
    await new Promise((r) => setTimeout(r, 80))
    expect(peak).toBe(2)
    expect(apiRequest).toHaveBeenCalledTimes(6)
  })

  it('shares the cache between consumers', async () => {
    apiRequest.mockImplementation(async (url: string) => detail(url))
    useTrendDetails(ref(['React']))
    await settle()
    const second = useTrendDetails(ref(['react']))
    await settle()
    expect(apiRequest).toHaveBeenCalledTimes(1)
    expect(second.entries.value.react!.status).toBe('ok')
  })

  it('does not fetch a name that was removed while it waited in the queue', async () => {
    const first = deferred()
    apiRequest.mockImplementation((url: string) =>
      url.endsWith('/slow') ? first.promise : Promise.resolve(detail(url)),
    )
    const names = ref(['slow', 'waiting'])
    useTrendDetails(names, { concurrency: 1 })
    await nextTick()
    names.value = ['slow']
    first.resolve(detail('slow'))
    await settle()
    expect(apiRequest.mock.calls.map((c) => c[0])).toEqual(['/api/trends/slow'])
  })

  it('retries one name on demand', async () => {
    apiRequest.mockRejectedValueOnce(Object.assign(new Error('x'), { status: 503 }))
    apiRequest.mockResolvedValue(detail('react'))
    const d = useTrendDetails(ref(['react']))
    await settle()
    expect(d.entries.value.react!.status).toBe('error')
    await d.retry('react')
    expect(d.entries.value.react!.status).toBe('ok')
  })

  it('does not retry a not-found name by itself', async () => {
    apiRequest.mockRejectedValue(Object.assign(new Error('x'), { status: 404 }))
    useTrendDetails(ref(['ghost']))
    await settle()
    expect(apiRequest).toHaveBeenCalledTimes(1)
  })

  it('does not leave a shared name idle when one consumer drops it', async () => {
    const gate = deferred()
    apiRequest.mockImplementation((url: string) =>
      url.endsWith('/block') ? gate.promise : Promise.resolve(detail(url)),
    )
    const a = ref(['block', 'shared'])
    useTrendDetails(a, { concurrency: 1 })
    const b = useTrendDetails(ref(['shared']), { concurrency: 1 })
    await nextTick()
    a.value = ['block']
    gate.resolve(detail('block'))
    await settle()
    expect(b.entries.value.shared!.status).toBe('ok')
  })

  it('applies one concurrency limit across consumers', async () => {
    let inFlight = 0
    let peak = 0
    apiRequest.mockImplementation(async (url: string) => {
      inFlight++
      peak = Math.max(peak, inFlight)
      await new Promise((r) => setTimeout(r, 5))
      inFlight--
      return detail(url)
    })
    useTrendDetails(ref(['a', 'b', 'c']), { concurrency: 2 })
    useTrendDetails(ref(['d', 'e', 'f']), { concurrency: 2 })
    await new Promise((r) => setTimeout(r, 80))
    expect(peak).toBe(2)
  })

  it('does not re-request a name that just failed when the list changes', async () => {
    apiRequest.mockImplementation(async (url: string) => {
      if (url.endsWith('/broken')) throw Object.assign(new Error('x'), { status: 503 })
      return detail(url)
    })
    const names = ref(['broken'])
    useTrendDetails(names)
    await settle()
    names.value = ['broken', 'react']
    await settle()
    const brokenCalls = apiRequest.mock.calls.filter((c) => c[0].endsWith('/broken')).length
    expect(brokenCalls).toBe(1)
  })
})
