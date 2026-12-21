import { isIP } from 'node:net'
import { signRequest } from './hmac'

/** Header the backend reads for the end user's IP. It trusts it only on signed requests. */
export const CLIENT_IP_HEADER = 'X-Client-IP'

const UPSTREAM_TIMEOUT_MS = 25_000
const MAX_QUERY_LENGTH = 2000

/** Backend endpoints the dashboard may reach. Anything else is rejected, so this is not an open proxy. */
const ALLOWED_PATHS: RegExp[] = [
  /^(status|stats|predictions|news|track-record|methodology|trends)$/,
  /^trends\/(names|by-category)$/,
  /^content\/(daily|weekly|monthly)$/,
  /^trends\/[^/]{1,200}$/,
  /^trends\/[^/]{1,200}\/lifecycle$/,
]

export const isAllowedPath = (path: string): boolean => ALLOWED_PATHS.some((re) => re.test(path))

/**
 * Splits `/api/trends/pytorch` into decoded segments. Returns null for anything that is not a
 * plain path (bad encoding, empty or dot segments, separators or control characters).
 */
export const parseApiSegments = (pathname: string): string[] | null => {
  if (!pathname.startsWith('/api/')) return null
  const segments: string[] = []
  for (const raw of pathname.slice('/api/'.length).split('/')) {
    let seg: string
    try {
      seg = decodeURIComponent(raw)
    } catch {
      return null
    }
    if (!seg || seg === '.' || seg === '..' || /[/\\\u0000-\u001f\u007f]/.test(seg)) return null
    segments.push(seg)
  }
  return segments
}

/** The single place that decides which IP header to send. Returns {} for a missing or invalid IP. */
export const clientIpHeaders = (ip: string | undefined): Record<string, string> =>
  ip && isIP(ip) ? { [CLIENT_IP_HEADER]: ip } : {}

/**
 * Picks the visitor's IP. Vercel sets `x-real-ip` itself, so it wins. The forwarded value is the
 * fallback for other hosts. Both must be valid bare IPs, otherwise the header is not sent.
 */
export const pickClientIp = (
  realIp: string | undefined,
  forwardedIp: string | undefined,
): string | undefined => [realIp?.trim(), forwardedIp?.trim()].find((ip) => ip && isIP(ip))

export interface ProxyInput {
  method: string
  /** Request pathname, for example `/api/trends/pytorch`. */
  pathname: string
  /** Raw query string including the leading `?`, or an empty string. */
  search: string
  clientIp?: string
  secret: string
  /** Backend base URL without a trailing slash. */
  apiUrl: string
  fetcher?: typeof fetch
}

export interface ProxyResult {
  status: number
  body: string
  headers: Record<string, string>
}

const json = (status: number, error: string): ProxyResult => ({
  status,
  body: JSON.stringify({ error }),
  headers: { 'content-type': 'application/json' },
})

/** Signs a GET to the backend and returns its status, body and relevant headers unchanged. */
export async function proxyApiRequest(input: ProxyInput): Promise<ProxyResult> {
  const { method, pathname, search, clientIp, secret, apiUrl, fetcher = fetch } = input

  if (method.toUpperCase() !== 'GET') return json(405, 'Method not allowed')

  const segments = parseApiSegments(pathname)
  if (!segments || !isAllowedPath(segments.join('/'))) return json(404, 'Not found')
  if (search.length > MAX_QUERY_LENGTH) return json(400, 'Query too long')

  // The backend verifies the decoded path (`request.url.path`) without the query string.
  const signedPath = `/api/${segments.join('/')}`
  const target = `${apiUrl.replace(/\/+$/, '')}/api/${segments.map(encodeURIComponent).join('/')}${search}`

  const headers: Record<string, string> = { Accept: 'application/json' }
  if (secret) {
    const { signature, timestamp } = await signRequest('GET', signedPath, secret)
    headers['X-Timestamp'] = timestamp
    headers['X-Signature'] = signature
  }
  Object.assign(headers, clientIpHeaders(clientIp))

  let res: Response
  try {
    res = await fetcher(target, {
      method: 'GET',
      headers,
      redirect: 'manual',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    })
  } catch (err) {
    const timedOut =
      err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')
    return timedOut ? json(504, 'Upstream timed out') : json(502, 'Upstream unavailable')
  }

  const out: Record<string, string> = {}
  const contentType = res.headers.get('content-type')
  if (contentType) out['content-type'] = contentType
  const retryAfter = res.headers.get('retry-after')
  if (retryAfter) out['retry-after'] = retryAfter
  const cacheControl = res.headers.get('cache-control')
  if (cacheControl && res.ok) out['cache-control'] = cacheControl

  return { status: res.status, body: await res.text(), headers: out }
}
