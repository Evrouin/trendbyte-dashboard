import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick, reactive } from 'vue'
import {
  useQueryState,
  queryString,
  queryNumber,
  queryEnum,
  queryList,
} from '../app/composables/useQueryState'

const route = reactive<{ query: Record<string, string | string[]>; hash: string }>({
  query: {},
  hash: '',
})
const replace = vi.fn(async ({ query }: { query: Record<string, string> }) => {
  route.query = { ...query }
})
vi.stubGlobal('useRoute', () => route)
vi.stubGlobal('useRouter', () => ({ replace }))

const tick = async () => {
  await nextTick()
  await new Promise((r) => setTimeout(r))
}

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
    await tick()
    expect(replace).toHaveBeenCalledWith({ query: { q: 'vue' }, hash: undefined })
    q.value = ''
    await tick()
    expect(replace).toHaveBeenLastCalledWith({ query: {}, hash: undefined })
  })

  it('does not loop: a URL change that matches the state writes nothing', async () => {
    const q = useQueryState('q', queryString())
    route.query = { q: 'go' }
    await tick()
    expect(q.value).toBe('go')
    expect(replace).not.toHaveBeenCalled()
  })

  it('keeps the URL hash when the query changes', async () => {
    route.hash = '#history'
    const q = useQueryState('q', queryString())
    q.value = 'rust'
    await tick()
    expect(replace).toHaveBeenCalledWith({ query: { q: 'rust' }, hash: '#history' })
    route.hash = ''
  })

  it('keeps other query keys', async () => {
    route.query = { days: '14' }
    const q = useQueryState('q', queryString())
    q.value = 'rust'
    await tick()
    expect(replace).toHaveBeenCalledWith({ query: { days: '14', q: 'rust' }, hash: undefined })
  })

  it('round-trips a list', async () => {
    const t = useQueryState('t', queryList({ max: 5 }))
    t.value = ['React', 'Vue']
    await tick()
    expect(route.query.t).toBe('React,Vue')
  })

  it('keeps both keys when two states change in the same tick', async () => {
    const sort = useQueryState('sort', queryString())
    const dir = useQueryState('dir', queryString())
    sort.value = 'score'
    dir.value = 'asc'
    await tick()
    expect(route.query).toEqual({ sort: 'score', dir: 'asc' })
    expect(replace).toHaveBeenCalledTimes(1)
  })
})

describe('useQueryState rewrites a URL that parsing changed', () => {
  it('cuts a list that is too long and updates the address', async () => {
    route.query = { t: 'a,b,c,d,e,f,g' }
    const t = useQueryState('t', queryList({ max: 5 }))
    expect(t.value).toHaveLength(5)
    await tick()
    expect(route.query.t).toBe('a,b,c,d,e')
  })
})
