import type { FetchOptions } from 'ofetch'
import { normalizeApiError } from './apiError'

export type Fetcher = <T>(url: string, options: FetchOptions) => Promise<T>

export interface ApiRequestOptions {
  params?: Record<string, unknown>
  /** Per-attempt timeout in ms. */
  timeout?: number
  /** Extra attempts after the first one. Only network, timeout, 5xx and 429 are retried. */
  retries?: number
  /** Base delay in ms. It doubles on every attempt. */
  retryDelay?: number
  /** Time in ms after which the request counts as slow. */
  slowAfter?: number
  /** Called once if the request is still pending after `slowAfter`. */
  onSlow?: () => void
  /** Called when a request that was reported slow finishes (success or failure). */
  onSettle?: () => void
  fetcher?: Fetcher
  sleep?: (ms: number) => Promise<void>
}

export const API_TIMEOUT = 30_000
export const API_SLOW_AFTER = 4_000
const MAX_RETRY_AFTER_MS = 10_000

const defaultFetcher: Fetcher = <T>(url: string, options: FetchOptions) =>
  $fetch(url, options as Parameters<typeof $fetch>[1]) as Promise<T>

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export async function apiRequest<T>(url: string, options: ApiRequestOptions = {}): Promise<T> {
  const {
    params,
    timeout = API_TIMEOUT,
    retries = 2,
    retryDelay = 800,
    slowAfter = API_SLOW_AFTER,
    onSlow,
    onSettle,
    fetcher = defaultFetcher,
    sleep = defaultSleep,
  } = options

  let slow = false
  const slowTimer = setTimeout(() => {
    slow = true
    onSlow?.()
  }, slowAfter)

  try {
    for (let attempt = 0; ; attempt++) {
      try {
        return await fetcher<T>(url, { params, timeout, retry: 0 })
      } catch (err) {
        const normalized = normalizeApiError(err)
        if (!normalized.retryable || attempt >= retries) throw err
        const wait = normalized.retryAfter
          ? Math.min(normalized.retryAfter * 1000, MAX_RETRY_AFTER_MS)
          : retryDelay * 2 ** attempt
        await sleep(wait)
      }
    }
  } finally {
    clearTimeout(slowTimer)
    if (slow) onSettle?.()
  }
}
