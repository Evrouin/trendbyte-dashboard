import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useTrendsStore } from '../app/stores/trends'

describe('useTrendsStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('starts with empty state', () => {
    const store = useTrendsStore()
    expect(store.trends).toEqual([])
    expect(store.stats).toBeNull()
    expect(store.predictions).toEqual([])
    expect(store.news).toEqual([])
  })

  it('isStale returns true when no data fetched', () => {
    const store = useTrendsStore()
    expect(store.isStale('trends-30-30')).toBe(true)
  })

  it('isStale returns false after fetch', () => {
    const store = useTrendsStore()
    store.lastFetched['test-key'] = Date.now()
    expect(store.isStale('test-key')).toBe(false)
  })

  it('isStale returns true after TTL expires', () => {
    const store = useTrendsStore()
    store.lastFetched['test-key'] = Date.now() - 6 * 60 * 1000
    expect(store.isStale('test-key')).toBe(true)
  })

  it('invalidate clears all timestamps', () => {
    const store = useTrendsStore()
    store.lastFetched = { a: Date.now(), b: Date.now() }
    store.invalidate()
    expect(store.lastFetched).toEqual({})
  })
})

describe('useTrendsStore fetching', () => {
  const apiRequest = vi.hoisted(() => vi.fn())
  vi.mock('../app/utils/apiRequest', () => ({ apiRequest }))

  beforeEach(() => {
    setActivePinia(createPinia())
    apiRequest.mockReset()
    vi.stubGlobal('useRuntimeConfig', () => ({ public: { apiUrl: 'http://api' } }))
    vi.stubGlobal('useApiSlow', () => ({ hooks: {} }))
  })

  it('keeps results for different params separate', async () => {
    apiRequest.mockImplementation(async (_url: string, o: any) => ({
      trends: [{ name: `limit-${o.params.limit}` }],
    }))
    const store = useTrendsStore()
    await store.fetchTrends(7, 10)
    await store.fetchTrends(30, 20)
    await store.fetchTrends(7, 10)

    expect(apiRequest).toHaveBeenCalledTimes(2)
    expect(store.trends[0]?.name).toBe('limit-10')
    expect(store.getTrends(30, 20)[0]?.name).toBe('limit-20')
  })

  it('records errors without throwing and clears them on success', async () => {
    apiRequest.mockRejectedValueOnce(Object.assign(new Error('x'), { status: 503 }))
    const store = useTrendsStore()
    await expect(store.fetchStats()).resolves.toBeUndefined()
    expect(store.errorFor('stats')?.kind).toBe('server')
    expect(store.isLoading('stats')).toBe(false)

    apiRequest.mockResolvedValueOnce({ total_mentions: 1 })
    await store.fetchStats()
    expect(store.errorFor('stats')).toBeNull()
    expect(store.stats?.total_mentions).toBe(1)
  })

  it('shares one request between concurrent callers', async () => {
    apiRequest.mockResolvedValue({ predictions: [] })
    const store = useTrendsStore()
    await Promise.all([store.fetchPredictions(5), store.fetchPredictions(5)])
    expect(apiRequest).toHaveBeenCalledTimes(1)
  })

  it('refetches when forced', async () => {
    apiRequest.mockResolvedValue({ news: [] })
    const store = useTrendsStore()
    await store.fetchNews({ limit: 5 })
    await store.fetchNews({ limit: 5 }, true)
    expect(apiRequest).toHaveBeenCalledTimes(2)
  })

  it('keeps base_rate and as_of next to the predictions', async () => {
    apiRequest.mockResolvedValue({
      predictions: [{ name: 'PyTorch', confidence: 0.3 }],
      base_rate: 0.095,
      as_of: '2026-12-20T18:22:26Z',
    })
    const store = useTrendsStore()
    await store.fetchPredictions(5)
    expect(store.getPredictions(5)).toHaveLength(1)
    expect(store.getPredictionsMeta(5)).toEqual({
      base_rate: 0.095,
      as_of: '2026-12-20T18:22:26Z',
    })
  })

  it('returns null meta before predictions load or in rule mode', async () => {
    const store = useTrendsStore()
    expect(store.getPredictionsMeta(5)).toEqual({ base_rate: null, as_of: null })
    apiRequest.mockResolvedValue({ predictions: [] })
    await store.fetchPredictions(5)
    expect(store.getPredictionsMeta(5)).toEqual({ base_rate: null, as_of: null })
  })
})
