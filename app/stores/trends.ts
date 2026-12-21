import { defineStore } from 'pinia'
import type { Trend, Stats, Prediction, PredictionsMeta } from '~/types'
import { apiRequest } from '~/utils/apiRequest'
import { normalizeApiError, type ApiError } from '~/utils/apiError'

export interface NewsItem {
  source: string
  name: string
  url: string
  description: string
  stars: number
  collected_at: string
}

interface TrendsState {
  /** Latest requested trends. Prefer `getTrends(days, limit)` when params matter. */
  trends: Trend[]
  stats: Stats | null
  predictions: Prediction[]
  news: NewsItem[]
  /** Cached results per request key, so different params never overwrite each other. */
  cache: Record<string, unknown>
  lastFetched: Record<string, number>
  loading: Record<string, boolean>
  errors: Record<string, ApiError | null>
}

const CACHE_TTL = 5 * 60 * 1000

const keys = {
  trends: (days: number, limit: number) => `trends-${days}-${limit}`,
  stats: () => 'stats',
  predictions: (limit: number) => `predictions-${limit}`,
  predictionsMeta: (limit: number) => `predictions-meta-${limit}`,
  news: (params: Record<string, string | number>) => `news-${JSON.stringify(params)}`,
}

// Requests already in flight, so two components asking for the same key share one call.
const inflight = new Map<string, Promise<void>>()

export const useTrendsStore = defineStore('trends', {
  state: (): TrendsState => ({
    trends: [],
    stats: null,
    predictions: [],
    news: [],
    cache: {},
    lastFetched: {},
    loading: {},
    errors: {},
  }),

  getters: {
    getTrends:
      (state) =>
      (days = 30, limit = 30) =>
        (state.cache[keys.trends(days, limit)] as Trend[] | undefined) ?? [],
    getPredictions:
      (state) =>
      (limit = 10) =>
        (state.cache[keys.predictions(limit)] as Prediction[] | undefined) ?? [],
    /** `base_rate` and `as_of` from the last predictions response. */
    getPredictionsMeta:
      (state) =>
      (limit = 10): PredictionsMeta =>
        (state.cache[keys.predictionsMeta(limit)] as PredictionsMeta | undefined) ?? {
          base_rate: null,
          as_of: null,
        },
    getNews:
      (state) =>
      (params: Record<string, string | number> = { limit: 50 }) =>
        (state.cache[keys.news(params)] as NewsItem[] | undefined) ?? [],
  },

  actions: {
    /**
     * Loads `path` into the cache under `key`, passing the response through `select`.
     * Never throws: failures are recorded and exposed through `errorFor(key)`.
     * Returns the cached value, which is served as-is while it is fresh.
     */
    async load<T, R>(
      key: string,
      path: string,
      select: (raw: T) => R,
      params?: Record<string, string | number>,
      force = false,
    ): Promise<R | undefined> {
      if (!force && key in this.cache && !this.isStale(key)) return this.cache[key] as R

      const existing = inflight.get(key)
      if (existing) {
        await existing
        return this.cache[key] as R | undefined
      }

      const config = useRuntimeConfig()
      const { hooks } = useApiSlow()
      this.loading[key] = true
      this.errors[key] = null

      const run = (async () => {
        try {
          const raw = await apiRequest<T>(`${config.public.apiUrl}${path}`, { params, ...hooks })
          this.cache[key] = select(raw)
          this.lastFetched[key] = Date.now()
        } catch (err) {
          this.errors[key] = normalizeApiError(err)
        } finally {
          this.loading[key] = false
          inflight.delete(key)
        }
      })()
      inflight.set(key, run)
      await run
      return this.cache[key] as R | undefined
    },

    async fetchTrends(days = 30, limit = 30, force = false) {
      const data = await this.load<{ trends: Trend[] }, Trend[]>(
        keys.trends(days, limit),
        '/api/trends',
        (r) => r.trends ?? [],
        { days, limit },
        force,
      )
      if (data) this.trends = data
    },

    async fetchStats(force = false) {
      const data = await this.load<Stats, Stats>(
        keys.stats(),
        '/api/stats',
        (r) => r,
        undefined,
        force,
      )
      if (data) this.stats = data
    },

    async fetchPredictions(limit = 10, force = false) {
      const data = await this.load<
        { predictions: Prediction[]; base_rate?: number | null; as_of?: string | null },
        Prediction[]
      >(
        keys.predictions(limit),
        '/api/predictions',
        (r) => {
          this.cache[keys.predictionsMeta(limit)] = {
            base_rate: r.base_rate ?? null,
            as_of: r.as_of ?? null,
          } satisfies PredictionsMeta
          return r.predictions ?? []
        },
        { limit },
        force,
      )
      if (data) this.predictions = data
    },

    async fetchNews(params: Record<string, string | number> = { limit: 50 }, force = false) {
      const data = await this.load<{ news: NewsItem[] }, NewsItem[]>(
        keys.news(params),
        '/api/news',
        (r) => r.news ?? [],
        params,
        force,
      )
      if (data) this.news = data
    },

    isLoading(key: string) {
      return !!this.loading[key]
    },

    errorFor(key: string) {
      return this.errors[key] ?? null
    },

    isStale(key: string) {
      const last = this.lastFetched[key]
      if (!last) return true
      return Date.now() - last > CACHE_TTL
    },

    invalidate() {
      this.lastFetched = {}
    },
  },
})

export const trendsKeys = keys
