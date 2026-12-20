export type ApiErrorKind =
  | 'not-found'
  | 'rate-limit'
  | 'unauthorized'
  | 'forbidden'
  | 'client'
  | 'server'
  | 'network'
  | 'timeout'
  | 'unknown'

export interface ApiError {
  kind: ApiErrorKind
  status: number | null
  message: string
  retryable: boolean
  /** Seconds suggested by the server (Retry-After), if any. */
  retryAfter: number | null
}

const MESSAGES: Record<ApiErrorKind, string> = {
  'not-found': 'We could not find what you were looking for.',
  'rate-limit': 'Too many requests. Please wait a moment and try again.',
  unauthorized: 'The API rejected this request.',
  forbidden: 'You do not have access to this resource.',
  client: 'The request could not be completed.',
  server: 'The API ran into a problem. Please try again.',
  network:
    'Could not reach the TrendByte data feed. It may still be booting, which can take up to 30 seconds.',
  timeout: 'The data feed is taking longer than usual to respond. Give it a moment and try again.',
  unknown: 'Something went wrong.',
}

const RETRYABLE: ApiErrorKind[] = ['rate-limit', 'server', 'network', 'timeout']

const isApiError = (e: unknown): e is ApiError =>
  !!e && typeof e === 'object' && 'kind' in e && 'retryable' in e && 'message' in e

const kindFromStatus = (status: number): ApiErrorKind => {
  if (status === 404) return 'not-found'
  if (status === 429) return 'rate-limit'
  if (status === 401) return 'unauthorized'
  if (status === 403) return 'forbidden'
  if (status >= 500) return 'server'
  if (status >= 400) return 'client'
  return 'unknown'
}

const readRetryAfter = (err: any): number | null => {
  const headers = err?.response?.headers
  const raw =
    typeof headers?.get === 'function' ? headers.get('retry-after') : headers?.['retry-after']
  const seconds = Number(raw)
  return Number.isFinite(seconds) && seconds > 0 ? seconds : null
}

/** Turns anything thrown by ofetch / Nuxt / fetch into a predictable shape. */
export function normalizeApiError(err: unknown): ApiError {
  if (isApiError(err)) return err

  const e = err as any
  const rawStatus = e?.status ?? e?.statusCode ?? e?.response?.status
  const status = typeof rawStatus === 'number' ? rawStatus : null

  let kind: ApiErrorKind
  if (status !== null) {
    kind = kindFromStatus(status)
  } else {
    const text = `${e?.name ?? ''} ${e?.message ?? ''} ${e?.cause?.name ?? ''}`
    if (/timeout|timed out|abort/i.test(text)) kind = 'timeout'
    else if (
      err instanceof TypeError ||
      /FetchError|failed to fetch|fetch failed|network|load failed/i.test(text)
    )
      kind = 'network'
    else kind = 'unknown'
  }

  return {
    kind,
    status,
    message: MESSAGES[kind],
    retryable: RETRYABLE.includes(kind),
    retryAfter: readRetryAfter(e),
  }
}
