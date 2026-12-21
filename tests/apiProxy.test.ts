import { describe, it, expect, vi, afterEach } from 'vitest'
import { createHmac } from 'node:crypto'
import {
  proxyApiRequest,
  parseApiSegments,
  isAllowedPath,
  clientIpHeaders,
  pickClientIp,
} from '../server/utils/apiProxy'

const SECRET = 'test-secret'
const base = { method: 'GET', search: '', secret: SECRET, apiUrl: 'https://backend.test/' }

const upstream = (body: unknown, init: ResponseInit = {}) =>
  vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'content-type': 'application/json' },
      ...init,
    }),
  )

afterEach(() => vi.useRealTimers())

describe('proxyApiRequest signing', () => {
  it('signs {timestamp}GET{path} with the private secret, without the query string', async () => {
    const fetcher = upstream({ ok: true })
    await proxyApiRequest({
      ...base,
      pathname: '/api/trends',
      search: '?days=7&limit=5',
      fetcher: fetcher as unknown as typeof fetch,
    })

    const [url, init] = fetcher.mock.calls[0]!
    expect(url).toBe('https://backend.test/api/trends?days=7&limit=5')
    const h = init.headers as Record<string, string>
    const expected = createHmac('sha256', SECRET)
      .update(`${h['X-Timestamp']}GET/api/trends`)
      .digest('hex')
    expect(h['X-Signature']).toBe(expected)
    expect(Math.abs(Number(h['X-Timestamp']) - Date.now() / 1000)).toBeLessThan(5)
  })

  it('signs the decoded path and encodes it in the URL', async () => {
    const fetcher = upstream({})
    await proxyApiRequest({
      ...base,
      pathname: '/api/trends/c%2Bplus',
      fetcher: fetcher as unknown as typeof fetch,
    })
    const [url, init] = fetcher.mock.calls[0]!
    expect(url).toBe('https://backend.test/api/trends/c%2Bplus')
    const h = init.headers as Record<string, string>
    const expected = createHmac('sha256', SECRET)
      .update(`${h['X-Timestamp']}GET/api/trends/c+plus`)
      .digest('hex')
    expect(h['X-Signature']).toBe(expected)
  })

  it('sends no signature headers when no secret is configured', async () => {
    const fetcher = upstream({})
    await proxyApiRequest({
      ...base,
      secret: '',
      pathname: '/api/stats',
      fetcher: fetcher as unknown as typeof fetch,
    })
    const h = fetcher.mock.calls[0]![1].headers as Record<string, string>
    expect(h['X-Signature']).toBeUndefined()
    expect(h['X-Timestamp']).toBeUndefined()
  })
})

describe('proxyApiRequest client IP', () => {
  const run = async (clientIp: string | undefined) => {
    const fetcher = upstream({})
    await proxyApiRequest({
      ...base,
      pathname: '/api/stats',
      clientIp,
      fetcher: fetcher as unknown as typeof fetch,
    })
    return fetcher.mock.calls[0]![1].headers as Record<string, string>
  }

  it('forwards a valid IPv4 and IPv6 address as X-Client-IP', async () => {
    expect((await run('203.0.113.7'))['X-Client-IP']).toBe('203.0.113.7')
    expect((await run('2001:db8::1'))['X-Client-IP']).toBe('2001:db8::1')
  })

  it('omits the header for missing or invalid values', async () => {
    expect((await run(undefined))['X-Client-IP']).toBeUndefined()
    expect((await run('203.0.113.7:8080'))['X-Client-IP']).toBeUndefined()
    expect((await run('[2001:db8::1]'))['X-Client-IP']).toBeUndefined()
    expect((await run('not-an-ip'))['X-Client-IP']).toBeUndefined()
  })

  it('clientIpHeaders is the only place that names the header', () => {
    expect(clientIpHeaders('198.51.100.2')).toEqual({ 'X-Client-IP': '198.51.100.2' })
    expect(clientIpHeaders('')).toEqual({})
  })
})

describe('proxyApiRequest responses', () => {
  it('passes a 404 status and body through unchanged', async () => {
    const fetcher = upstream({ error: 'Trend not found' }, { status: 404 })
    const res = await proxyApiRequest({
      ...base,
      pathname: '/api/trends/not-a-real-tech',
      fetcher: fetcher as unknown as typeof fetch,
    })
    expect(res.status).toBe(404)
    expect(JSON.parse(res.body)).toEqual({ error: 'Trend not found' })
  })

  it('passes 422, 429 and 5xx through and forwards Retry-After', async () => {
    for (const status of [422, 429, 503]) {
      const fetcher = upstream({ error: 'x' }, { status, headers: { 'retry-after': '2' } })
      const res = await proxyApiRequest({
        ...base,
        pathname: '/api/stats',
        fetcher: fetcher as unknown as typeof fetch,
      })
      expect(res.status).toBe(status)
      expect(res.headers['retry-after']).toBe('2')
    }
  })

  it('forwards Cache-Control only for successful responses', async () => {
    const ok = await proxyApiRequest({
      ...base,
      pathname: '/api/stats',
      fetcher: upstream(
        {},
        { headers: { 'cache-control': 'public, max-age=60' } },
      ) as unknown as typeof fetch,
    })
    expect(ok.headers['cache-control']).toBe('public, max-age=60')

    const bad = await proxyApiRequest({
      ...base,
      pathname: '/api/stats',
      fetcher: upstream(
        {},
        { status: 500, headers: { 'cache-control': 'public, max-age=60' } },
      ) as unknown as typeof fetch,
    })
    expect(bad.headers['cache-control']).toBeUndefined()
  })

  it('returns 502 when the backend is unreachable and 504 on timeout', async () => {
    const down = vi.fn().mockRejectedValue(new TypeError('fetch failed'))
    expect(
      (
        await proxyApiRequest({
          ...base,
          pathname: '/api/stats',
          fetcher: down as unknown as typeof fetch,
        })
      ).status,
    ).toBe(502)

    const slow = vi.fn().mockRejectedValue(Object.assign(new Error('t'), { name: 'TimeoutError' }))
    expect(
      (
        await proxyApiRequest({
          ...base,
          pathname: '/api/stats',
          fetcher: slow as unknown as typeof fetch,
        })
      ).status,
    ).toBe(504)
  })
})

describe('proxyApiRequest guards', () => {
  const never = () => {
    const f = vi.fn()
    return { f, fetcher: f as unknown as typeof fetch }
  }

  it('rejects methods other than GET without calling the backend', async () => {
    const { f, fetcher } = never()
    for (const method of ['POST', 'PUT', 'DELETE', 'PATCH']) {
      const res = await proxyApiRequest({ ...base, method, pathname: '/api/stats', fetcher })
      expect(res.status).toBe(405)
    }
    expect(f).not.toHaveBeenCalled()
  })

  it('rejects paths that are not on the allow-list', async () => {
    const { f, fetcher } = never()
    for (const pathname of [
      '/api/admin',
      '/api/correlations',
      '/api/reports/latest',
      '/api/trends/a/b',
      '/api/content/yearly',
      '/api/trends/%2e%2e/admin',
      '/api/trends/..%2fadmin',
      '/api/trends/%',
      '/health',
      '/api/',
    ]) {
      const res = await proxyApiRequest({ ...base, pathname, fetcher })
      expect(res.status, pathname).toBe(404)
    }
    expect(f).not.toHaveBeenCalled()
  })

  it('rejects an over-long query string', async () => {
    const { f, fetcher } = never()
    const res = await proxyApiRequest({
      ...base,
      pathname: '/api/trends',
      search: `?q=${'a'.repeat(2100)}`,
      fetcher,
    })
    expect(res.status).toBe(400)
    expect(f).not.toHaveBeenCalled()
  })

  it('allows every endpoint the dashboard calls', () => {
    for (const p of [
      'status',
      'stats',
      'predictions',
      'news',
      'track-record',
      'methodology',
      'trends',
      'trends/names',
      'trends/by-category',
      'trends/pytorch',
      'trends/pytorch/lifecycle',
      'content/daily',
      'content/weekly',
      'content/monthly',
    ]) {
      expect(isAllowedPath(p), p).toBe(true)
    }
  })

  it('parses segments and refuses dot or separator segments', () => {
    expect(parseApiSegments('/api/trends/pytorch')).toEqual(['trends', 'pytorch'])
    expect(parseApiSegments('/api/trends//x')).toBeNull()
    expect(parseApiSegments('/api/trends/%5Cx')).toBeNull()
  })
})

describe('pickClientIp', () => {
  it('prefers x-real-ip over the forwarded address', () => {
    expect(pickClientIp('203.0.113.7', '198.51.100.2')).toBe('203.0.113.7')
  })

  it('falls back to the forwarded address when x-real-ip is missing or invalid', () => {
    expect(pickClientIp(undefined, '198.51.100.2')).toBe('198.51.100.2')
    expect(pickClientIp('garbage', '198.51.100.2')).toBe('198.51.100.2')
    expect(pickClientIp('', '2001:db8::1')).toBe('2001:db8::1')
  })

  it('returns undefined when nothing is a valid IP', () => {
    expect(pickClientIp(undefined, undefined)).toBeUndefined()
    expect(pickClientIp('1.2.3.4:80', 'x')).toBeUndefined()
  })
})
