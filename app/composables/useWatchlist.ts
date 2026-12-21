import { computed, getCurrentInstance, onMounted, ref } from 'vue'

const KEY = 'trendbyte-watchlist'

/** Keeps non-empty strings, trims them and drops case-insensitive duplicates (first spelling wins). */
export function normalizeWatchlist(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const item of raw) {
    if (typeof item !== 'string') continue
    const name = item.trim()
    const key = name.toLowerCase()
    if (!name || seen.has(key)) continue
    seen.add(key)
    out.push(name)
  }
  return out
}

function readStorage(): string[] {
  try {
    return normalizeWatchlist(JSON.parse(localStorage.getItem(KEY) || '[]'))
  } catch {
    return []
  }
}

// Shared by every caller, so a toggle on one page and the table on another stay in sync.
const names = ref<string[]>([])
let initialised = false

function init() {
  if (initialised || typeof window === 'undefined') return
  initialised = true
  names.value = readStorage()
  window.addEventListener('storage', (e) => {
    if (e.key === KEY || e.key === null) names.value = readStorage()
  })
}

const persist = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(names.value))
  } catch {
    // Storage can be full or blocked. The list still works for this session.
  }
}

/** Test helper: forget loaded state so the next call reads storage again. */
export function resetWatchlistForTests() {
  initialised = false
  names.value = []
}

export function useWatchlist() {
  // Inside a component, read storage after mount so the first client render matches the server.
  if (getCurrentInstance()) onMounted(init)
  else init()

  const index = (name: string) =>
    names.value.findIndex((n) => n.toLowerCase() === name.trim().toLowerCase())

  const add = (name: string): { ok: boolean; reason?: 'empty' | 'duplicate' } => {
    const clean = name.trim()
    if (!clean) return { ok: false, reason: 'empty' }
    if (index(clean) !== -1) return { ok: false, reason: 'duplicate' }
    names.value = [...names.value, clean]
    persist()
    return { ok: true }
  }

  const remove = (name: string): { name: string; index: number } | null => {
    const i = index(name)
    if (i === -1) return null
    const removed = names.value[i]!
    names.value = names.value.filter((_, n) => n !== i)
    persist()
    return { name: removed, index: i }
  }

  /** Puts a removed name back where it was, for undo. */
  const restore = (name: string, at: number) => {
    if (index(name) !== -1) return
    const next = [...names.value]
    next.splice(Math.min(Math.max(at, 0), next.length), 0, name.trim())
    names.value = next
    persist()
  }

  const replaceAll = (list: string[]) => {
    names.value = normalizeWatchlist(list)
    persist()
  }

  const has = (name: string) => index(name) !== -1

  return {
    list: computed(() => names.value),
    count: computed(() => names.value.length),
    add,
    remove,
    restore,
    replaceAll,
    has,
  }
}
