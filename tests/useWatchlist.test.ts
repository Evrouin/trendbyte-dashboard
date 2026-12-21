import { describe, it, expect, beforeEach } from 'vitest'
import {
  useWatchlist,
  normalizeWatchlist,
  resetWatchlistForTests,
} from '../app/composables/useWatchlist'

beforeEach(() => {
  localStorage.clear()
  resetWatchlistForTests()
})

describe('useWatchlist', () => {
  it('survives corrupt storage', () => {
    localStorage.setItem('trendbyte-watchlist', '{not json')
    expect(() => useWatchlist()).not.toThrow()
    expect(useWatchlist().list.value).toEqual([])
  })

  it('drops junk and duplicates when loading', () => {
    localStorage.setItem(
      'trendbyte-watchlist',
      JSON.stringify(['React', 'react', 5, null, ' Vue ', '']),
    )
    expect(useWatchlist().list.value).toEqual(['React', 'Vue'])
    expect(normalizeWatchlist('nope')).toEqual([])
  })

  it('adds, rejects duplicates case-insensitively and empties, and persists', () => {
    const w = useWatchlist()
    expect(w.add('React')).toEqual({ ok: true })
    expect(w.add('react')).toEqual({ ok: false, reason: 'duplicate' })
    expect(w.add('   ')).toEqual({ ok: false, reason: 'empty' })
    expect(JSON.parse(localStorage.getItem('trendbyte-watchlist')!)).toEqual(['React'])
    expect(w.has('REACT')).toBe(true)
  })

  it('removes and restores a name at its old position', () => {
    const w = useWatchlist()
    ;['A', 'B', 'C'].forEach(w.add)
    const removed = w.remove('b')!
    expect(removed).toEqual({ name: 'B', index: 1 })
    expect(w.list.value).toEqual(['A', 'C'])
    w.restore(removed.name, removed.index)
    expect(w.list.value).toEqual(['A', 'B', 'C'])
    expect(w.remove('missing')).toBeNull()
  })

  it('shares state between callers and replaces the whole list', () => {
    const a = useWatchlist()
    const b = useWatchlist()
    a.add('Go')
    expect(b.list.value).toEqual(['Go'])
    b.replaceAll(['Rust', 'rust', 'Zig'])
    expect(a.list.value).toEqual(['Rust', 'Zig'])
    expect(a.count.value).toBe(2)
  })

  it('syncs from other tabs through the storage event', () => {
    const w = useWatchlist()
    localStorage.setItem('trendbyte-watchlist', JSON.stringify(['Elixir']))
    window.dispatchEvent(new StorageEvent('storage', { key: 'trendbyte-watchlist' }))
    expect(w.list.value).toEqual(['Elixir'])
  })
})
