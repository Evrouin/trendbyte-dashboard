import { ref, watch } from 'vue'

export interface QueryStateOptions<T> {
  parse: (raw: string | undefined) => T
  /** Returns undefined when the value should not appear in the URL. */
  serialize: (value: T) => string | undefined
  default: T
}

const first = (v: unknown): string | undefined => {
  const x = Array.isArray(v) ? v[0] : v
  return typeof x === 'string' ? x : undefined
}

export const queryString = (def = ''): QueryStateOptions<string> => ({
  parse: (raw) => (raw === undefined ? def : raw),
  serialize: (v) => (v === '' ? undefined : v),
  default: def,
})

export const queryNumber = (
  def: number,
  { min = -Infinity, max = Infinity }: { min?: number; max?: number } = {},
): QueryStateOptions<number> => ({
  parse: (raw) => {
    const n = Number(raw)
    return raw === undefined || raw === '' || !Number.isFinite(n)
      ? def
      : Math.min(Math.max(n, min), max)
  },
  serialize: (v) => String(v),
  default: def,
})

export const queryEnum = <T extends string>(
  values: readonly T[],
  def: T,
): QueryStateOptions<T> => ({
  parse: (raw) => (values.includes(raw as T) ? (raw as T) : def),
  serialize: (v) => v,
  default: def,
})

/** Comma separated list. Entries are trimmed and deduplicated, and the list is capped at `max`. */
export const queryList = ({ max = 50 }: { max?: number } = {}): QueryStateOptions<string[]> => ({
  parse: (raw) => {
    if (!raw) return []
    const seen = new Set<string>()
    const out: string[] = []
    for (const part of raw.split(',')) {
      const name = part.trim()
      const k = name.toLowerCase()
      if (!name || seen.has(k)) continue
      seen.add(k)
      out.push(name)
      if (out.length >= max) break
    }
    return out
  },
  serialize: (v) => (v.length ? v.join(',') : undefined),
  default: [],
})

// Writes from several states in the same tick are merged into one `replace`, so one key never
// overwrites another with a stale copy of the query.
const pending: Record<string, string | undefined> = {}
let flushScheduled = false

function queueWrite(
  route: { query: Record<string, unknown>; hash?: string },
  router: { replace: (to: { query: Record<string, unknown>; hash?: string }) => unknown },
  key: string,
  text: string | undefined,
) {
  pending[key] = text
  if (flushScheduled) return
  flushScheduled = true
  Promise.resolve().then(() => {
    flushScheduled = false
    const query: Record<string, unknown> = { ...route.query }
    for (const [k, v] of Object.entries(pending)) {
      if (v === undefined) delete query[k]
      else query[k] = v
      delete pending[k]
    }
    // Keep the hash, or a jump to #history would scroll back to the top when the query changes.
    router.replace({ query, hash: route.hash || undefined })
  })
}

/**
 * A ref that stays in sync with one query-string key. The URL is updated with `replace`, so it
 * does not fill the history, and the key is left out when the value equals the default.
 */
export function useQueryState<T>(key: string, options: QueryStateOptions<T>) {
  const route = useRoute()
  const router = useRouter()
  const state = ref(options.parse(first(route.query[key]))) as { value: T }

  const defaultText = options.serialize(options.default)

  // A URL that parsing had to change, for example a list cut to its maximum, is rewritten so
  // that copying the address copies what the page shows.
  const initial = first(route.query[key])
  if (initial !== undefined && typeof window !== 'undefined') {
    const text = options.serialize(state.value)
    const wanted = text === undefined || text === defaultText ? undefined : text
    if (wanted !== initial) queueWrite(route as never, router as never, key, wanted)
  }

  watch(
    () => state.value,
    (value) => {
      const text = options.serialize(value)
      const wanted = text === undefined || text === defaultText ? undefined : text
      if (wanted === first(route.query[key]) && !(key in pending)) return
      queueWrite(route as never, router as never, key, wanted)
    },
    { deep: true },
  )

  watch(
    () => route.query[key],
    (raw) => {
      // A local change that has not reached the URL yet is newer than the URL.
      if (key in pending) return
      const parsed = options.parse(first(raw))
      if (options.serialize(parsed) !== options.serialize(state.value)) state.value = parsed
    },
  )

  return state as import('vue').Ref<T>
}
