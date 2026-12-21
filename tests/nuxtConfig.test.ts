import { describe, it, expect, vi } from 'vitest'

vi.stubGlobal('defineNuxtConfig', (c: unknown) => c)

describe('nuxt.config runtimeConfig', () => {
  it('keeps the HMAC secret and backend URL private', async () => {
    const config = (await import('../nuxt.config')).default as {
      runtimeConfig: Record<string, unknown> & { public: Record<string, unknown> }
    }
    expect(Object.keys(config.runtimeConfig.public).filter((k) => /secret|hmac/i.test(k))).toEqual(
      [],
    )
    expect(Object.keys(config.runtimeConfig)).toEqual(
      expect.arrayContaining(['hmacSecret', 'apiUrl']),
    )
    // The browser must call its own origin, never the backend directly.
    expect(config.runtimeConfig.public.apiUrl).toBeUndefined()
  })
})
