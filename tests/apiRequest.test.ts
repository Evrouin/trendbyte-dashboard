import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { apiRequest } from '../app/utils/apiRequest'
import { normalizeApiError } from '../app/utils/apiError'

const httpError = (status: number, headers: Record<string, string> = {}) =>
  Object.assign(new Error(`HTTP ${status}`), {
    status,
    response: { status, headers: new Headers(headers) },
  })

describe('normalizeApiError', () => {
  it('maps status codes to kinds', () => {
    expect(normalizeApiError(httpError(404)).kind).toBe('not-found')
    expect(normalizeApiError(httpError(429)).kind).toBe('rate-limit')
    expect(normalizeApiError(httpError(401)).kind).toBe('unauthorized')
    expect(normalizeApiError(httpError(403)).kind).toBe('forbidden')
    expect(normalizeApiError(httpError(503)).kind).toBe('server')
    expect(normalizeApiError(httpError(400)).kind).toBe('client')
  })

  it('marks only transient errors as retryable', () => {
    expect(normalizeApiError(httpError(503)).retryable).toBe(true)
    expect(normalizeApiError(httpError(429)).retryable).toBe(true)
    expect(normalizeApiError(httpError(404)).retryable).toBe(false)
    expect(normalizeApiError(httpError(400)).retryable).toBe(false)
  })

  it('treats a 404 with an error body as a non-retryable not-found', () => {
    const err = Object.assign(new Error('HTTP 404'), {
      status: 404,
      data: { error: 'Trend not found' },
      response: { status: 404, headers: new Headers(), _data: { error: 'Trend not found' } },
    })
    const e = normalizeApiError(err)
    expect(e.kind).toBe('not-found')
    expect(e.retryable).toBe(false)
  })

  it('detects network and timeout errors without a status', () => {
    expect(normalizeApiError(new TypeError('Failed to fetch')).kind).toBe('network')
    const timeout = Object.assign(new Error('signal timed out'), { name: 'TimeoutError' })
    expect(normalizeApiError(timeout).kind).toBe('timeout')
  })

  it('reads Retry-After in seconds', () => {
    expect(normalizeApiError(httpError(429, { 'retry-after': '7' })).retryAfter).toBe(7)
  })

  it('is idempotent', () => {
    const once = normalizeApiError(httpError(500))
    expect(normalizeApiError(once)).toBe(once)
  })
})

describe('apiRequest', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  const sleep = () => Promise.resolve()

  it('returns data on success', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true })
    await expect(apiRequest('/x', { fetcher, sleep })).resolves.toEqual({ ok: true })
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('retries transient errors then succeeds', async () => {
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(httpError(503))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValue('done')
    await expect(apiRequest('/x', { fetcher, sleep })).resolves.toBe('done')
    expect(fetcher).toHaveBeenCalledTimes(3)
  })

  it('gives up after the configured retries', async () => {
    const fetcher = vi.fn().mockRejectedValue(httpError(500))
    await expect(apiRequest('/x', { fetcher, sleep, retries: 2 })).rejects.toBeDefined()
    expect(fetcher).toHaveBeenCalledTimes(3)
  })

  it('does not retry client errors', async () => {
    const fetcher = vi.fn().mockRejectedValue(httpError(404))
    await expect(apiRequest('/x', { fetcher, sleep })).rejects.toBeDefined()
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('does not retry a 404 with the {"error": "Trend not found"} body', async () => {
    const err = Object.assign(httpError(404), { data: { error: 'Trend not found' } })
    const fetcher = vi.fn().mockRejectedValue(err)
    const rejected = await apiRequest('/x', { fetcher, sleep }).catch((e) => e)
    expect(normalizeApiError(rejected)).toMatchObject({ kind: 'not-found', retryable: false })
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('backs off exponentially', async () => {
    const waits: number[] = []
    const fetcher = vi.fn().mockRejectedValue(httpError(500))
    const record = (ms: number) => {
      waits.push(ms)
      return Promise.resolve()
    }
    await apiRequest('/x', { fetcher, sleep: record, retryDelay: 100 }).catch(() => {})
    expect(waits).toEqual([100, 200])
  })

  it('honors Retry-After, capped at 10s', async () => {
    const waits: number[] = []
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(httpError(429, { 'retry-after': '60' }))
      .mockResolvedValue('ok')
    await apiRequest('/x', {
      fetcher,
      sleep: (ms) => {
        waits.push(ms)
        return Promise.resolve()
      },
    })
    expect(waits).toEqual([10_000])
  })

  it('flags slow requests and settles', async () => {
    const onSlow = vi.fn()
    const onSettle = vi.fn()
    let resolve!: (v: string) => void
    const fetcher = vi.fn(() => new Promise<string>((r) => (resolve = r)))
    const promise = apiRequest('/x', { fetcher: fetcher as any, onSlow, onSettle, slowAfter: 4000 })

    await vi.advanceTimersByTimeAsync(3999)
    expect(onSlow).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(2)
    expect(onSlow).toHaveBeenCalledTimes(1)
    expect(onSettle).not.toHaveBeenCalled()

    resolve('late')
    await promise
    expect(onSettle).toHaveBeenCalledTimes(1)
  })

  it('does not call onSettle for fast requests', async () => {
    const onSettle = vi.fn()
    const fetcher = vi.fn().mockResolvedValue(1)
    await apiRequest('/x', { fetcher, sleep, onSettle })
    expect(onSettle).not.toHaveBeenCalled()
  })
})
