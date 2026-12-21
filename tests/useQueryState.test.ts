import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick, reactive } from 'vue'
import {
  useQueryState,
  queryString,
  queryNumber,
  queryEnum,
  queryList,
} from '../app/composables/useQueryState'

const route = reactive<{ query: Record<string, string | string[]> }>({ query: {} })
const replace = vi.fn(async ({ query }: { query: Record<string, string> }) => {
  route.query = { ...query }
})
vi.stubGlobal('useRoute', () => route)
vi.stubGlobal('useRouter', () => ({ replace }))

beforeEach(() => {
  route.query = {}
  replace.mockClear()
})

describe('query helpers', () => {
  it('parse and cap lists', () => {
    const l = queryList({ max: 3 })
    expect(l.parse('React, Vue,react,Svelte,Go')).toEqual(['React', 'Vue', 'Svelte'])
    expect(l.parse(undefined)).toEqual([])
    expect(l.serialize([])).toBeUndefined()
    expect(l.serialize(['A', 'B'])).toBe('A,B')
  })

  it('clamp numbers and validate enums', () => {
    expect(queryNumber(7, { min: 1, max: 30 }).parse('99')).toBe(30)
    expect(queryNumber(7).parse('abc')).toBe(7)
    expect(queryEnum(['a', 'b'] as const, 'a').parse('z')).toBe('a')
    expect(queryString('x').parse(undefined)).toBe('x')
  })
})

describe('useQueryState', () => {
  it('reads the initial value from the URL', () => {
    route.query = { q: 'react' }
    expect(useQueryState('q', queryString()).value).toBe('react')
  })

  it('writes changes with replace and omits the default', async () => {
    const q = useQueryState('q', queryString())
    q.value = 'vue'
    await nextTick()
    expect(replace).toHaveBeenCalledWith({ query: { q: 'vue' } })
    q.value = ''
    await nextTick()
    expect(replace).toHaveBeenLastCalledWith({ query: {} })
  })

  it('does not loop: a URL change that matches the state writes nothing', async () => {
    const q = useQueryState('q', queryString())
    route.query = { q: 'go' }
    await nextTick()
    await nextTick()
    expect(q.value).toBe('go')
    expect(replace).not.toHaveBeenCalled()
  })

  it('keeps other query keys', async () => {
    route.query = { days: '14' }
    const q = useQueryState('q', queryString())
    q.value = 'rust'
    await nextTick()
    expect(replace).toHaveBeenCalledWith({ query: { days: '14', q: 'rust' } })
  })

  it('round-trips a list', async () => {
    const t = useQueryState('t', queryList({ max: 5 }))
    t.value = ['React', 'Vue']
    await nextTick()
    expect(route.query.t).toBe('React,Vue')
  })
})
