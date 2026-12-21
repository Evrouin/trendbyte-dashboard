import {
  computed,
  getCurrentInstance,
  onMounted,
  onScopeDispose,
  reactive,
  toValue,
  watch,
  type MaybeRef,
} from 'vue'
import type { TrendDetail } from '../types'
import { apiRequest } from '../utils/apiRequest'
import { normalizeApiError, type ApiError } from '../utils/apiError'
import { toSlug } from '../utils/trendPath'
import { useApiSlow } from './useApiSlow'

export type DetailStatus = 'idle' | 'loading' | 'ok' | 'notFound' | 'error'

export interface DetailEntry {
  data: TrendDetail | null
  status: DetailStatus
  error: ApiError | null
}

const TTL = 5 * 60 * 1000
const ERROR_BACKOFF = 30 * 1000

interface CacheEntry extends DetailEntry {
  at: number
}

// Shared by Lookup, Compare, Watchlist and the trend page, so one name is fetched once.
const cache = reactive<Record<string, CacheEntry>>({})
const inflight = new Map<string, Promise<void>>()

// Every live consumer registers what it wants. A queued request is skipped only when nobody does,
// and one limit applies to all consumers together.
interface Consumer {
  wants: () => Set<string>
  limit: number
}
const consumers = new Set<Consumer>()
let active = 0
const queue: (() => void)[] = []
const maxConcurrent = () => Math.min(3, ...[...consumers].map((c) => c.limit))
const pump = () => {
  while (active < maxConcurrent() && queue.length) {
    active++
    queue.shift()!()
  }
}
const isWanted = (name: string) => {
  const key = name.trim().toLowerCase()
  return [...consumers].some((c) => c.wants().has(key))
}
const isClient = () => typeof window !== 'undefined'

const keyOf = (name: string, granularity?: string) =>
  `${name.trim().toLowerCase()}|${granularity ?? ''}`

const IDLE: DetailEntry = { data: null, status: 'idle', error: null }

export function resetTrendDetailCacheForTests() {
  for (const k of Object.keys(cache)) delete cache[k]
  inflight.clear()
  consumers.clear()
  queue.length = 0
  active = 0
}

/**
 * Loads `/api/trends/{slug}` for a list of names with a concurrency limit. It never throws:
 * each name ends as `ok`, `notFound` (not retried) or `error`. One failure does not affect others.
 */
export function useTrendDetails(
  names: MaybeRef<string[]>,
  opts: { concurrency?: number; granularity?: MaybeRef<string | undefined> } = {},
) {
  const limit = Math.max(1, opts.concurrency ?? 3)
  const { hooks } = useApiSlow()

  const wanted = () => new Set(toValue(names).map((n) => n.trim().toLowerCase()))
  const consumer: Consumer = { wants: wanted, limit }
  // The server never fetches, and it would never run the cleanup either, so it does not register.
  if (isClient()) {
    consumers.add(consumer)
    onScopeDispose(() => consumers.delete(consumer))
  }
  const gran = () => toValue(opts.granularity)

  const load = (name: string, force = false): Promise<void> => {
    // The server renders loading states only. Fetching there would outlive the response.
    if (!isClient()) return Promise.resolve()
    const g = gran()
    const key = keyOf(name, g)
    const hit = cache[key]
    if (
      !force &&
      hit &&
      (hit.status === 'ok' || hit.status === 'notFound') &&
      Date.now() - hit.at < TTL
    )
      return Promise.resolve()
    // A name that just failed is not asked for again on every list change. Retry does force it.
    if (!force && hit?.status === 'error' && Date.now() - hit.at < ERROR_BACKOFF)
      return Promise.resolve()
    const running = inflight.get(key)
    if (running) return running

    cache[key] = {
      ...(hit ?? { ...IDLE, at: 0 }),
      status: 'loading',
      error: null,
      at: hit?.at ?? 0,
    }

    const task = new Promise<void>((resolve) => {
      queue.push(async () => {
        try {
          // A name removed while it waited in the queue is skipped, not fetched.
          if (!isWanted(name)) {
            if (cache[key]?.status === 'loading') cache[key] = { ...IDLE, at: 0 }
            return
          }
          const data = await apiRequest<TrendDetail>(`/api/trends/${toSlug(name)}`, {
            params: g ? { granularity: g } : undefined,
            ...hooks,
          })
          cache[key] = { data, status: 'ok', error: null, at: Date.now() }
        } catch (err) {
          const error = normalizeApiError(err)
          cache[key] = {
            data: null,
            status: error.kind === 'not-found' ? 'notFound' : 'error',
            error,
            at: Date.now(),
          }
        } finally {
          active--
          inflight.delete(key)
          resolve()
          pump()
        }
      })
      pump()
    })
    inflight.set(key, task)
    return task
  }

  const entries = computed<Record<string, DetailEntry>>(() => {
    const g = gran()
    const out: Record<string, DetailEntry> = {}
    for (const n of toValue(names)) {
      const e = cache[keyOf(n, g)]
      out[n] = e ? { data: e.data, status: e.status, error: e.error } : IDLE
    }
    return out
  })

  const loadAll = () => {
    for (const n of toValue(names)) void load(n)
  }

  // Inside a component, loading starts after mount so the first client render matches the
  // server render. Outside one (tests, scripts) it starts at once.
  if (getCurrentInstance()) onMounted(loadAll)
  else loadAll()

  watch(() => [toValue(names).join('\u0000'), gran()], loadAll)

  const count = (s: DetailStatus) =>
    Object.values(entries.value).filter((e) => e.status === s).length

  return {
    entries,
    retry: (name: string) => load(name, true),
    retryAll: () =>
      Promise.all(
        Object.entries(entries.value)
          .filter(([, e]) => e.status === 'error')
          .map(([n]) => load(n, true)),
      ).then(() => undefined),
    loadingCount: computed(() => count('loading')),
    /** Names that are loading or have not started yet. Use this for loading placeholders. */
    pendingCount: computed(() => count('loading') + count('idle')),
    okCount: computed(() => count('ok')),
    failedCount: computed(() => count('error') + count('notFound')),
  }
}
