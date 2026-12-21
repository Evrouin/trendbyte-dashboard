import { describe, it, expect, vi, beforeEach } from 'vitest'

const apiRequest = vi.fn()
const hooks = { onSlow: vi.fn(), onSettle: vi.fn() }
let mounted: (() => void) | undefined

vi.stubGlobal('defineNuxtPlugin', (fn: () => void) => fn)
vi.stubGlobal('useRuntimeConfig', () => ({ public: { apiUrl: 'https://api.test' } }))
vi.stubGlobal('useApiSlow', () => ({ hooks }))
vi.stubGlobal('useNuxtApp', () => ({
  hook: (_name: string, cb: () => void) => {
    mounted = cb
  },
}))
vi.stubGlobal('apiRequest', apiRequest)

beforeEach(() => {
  apiRequest.mockReset()
  mounted = undefined
})

describe('warm.client plugin', () => {
  it('pings /api/status with retries 0 and swallows errors', async () => {
    apiRequest.mockRejectedValue(new Error('down'))
    const plugin = (await import('../app/plugins/warm.client')).default as unknown as () => void
    plugin()
    expect(apiRequest).not.toHaveBeenCalled()
    expect(() => mounted?.()).not.toThrow()
    expect(apiRequest).toHaveBeenCalledTimes(1)
    const [url, opts] = apiRequest.mock.calls[0]!
    expect(url).toBe('https://api.test/api/status')
    expect(opts.retries).toBe(0)
    await new Promise((r) => setTimeout(r, 0))
  })
})
