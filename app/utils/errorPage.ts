export type ErrorAction = 'home' | 'retry' | 'wait'

export interface ErrorInfo {
  /** Short code shown on the page, e.g. "404". */
  code: string
  title: string
  message: string
  action: ErrorAction
  actionLabel: string
  /** Extra context shown under the message. */
  help?: string
  /** Seconds to wait before retrying (only for the "wait" action). */
  waitSeconds?: number
  suggestions: boolean
}

export interface ErrorInput {
  statusCode?: number | null
  /** ApiError kind, when the error came from the API layer. */
  kind?: string | null
  message?: string | null
  retryAfter?: number | null
}

const COLD_START_HELP =
  'The API runs on a free tier and sleeps when idle. The first request can take up to 30 seconds.'

const NETWORK_PATTERN = /failed to fetch|fetch failed|network|load failed|econnrefused|enotfound/i

export function describeError(input: ErrorInput = {}): ErrorInfo {
  const status = input.statusCode ?? null
  const kind = input.kind ?? null

  if (status === 404 || kind === 'not-found') {
    return {
      code: '404',
      title: 'Page not found',
      message: 'The page you are looking for does not exist or has moved.',
      action: 'home',
      actionLabel: 'Back to home',
      suggestions: true,
    }
  }

  if (status === 429 || kind === 'rate-limit') {
    const waitSeconds = Math.min(Math.max(Math.round(input.retryAfter ?? 30), 5), 120)
    return {
      code: '429',
      title: 'Too many requests',
      message: 'You are sending requests faster than the API allows.',
      action: 'wait',
      actionLabel: 'Try again',
      waitSeconds,
      suggestions: false,
    }
  }

  if (status === 401 || status === 403 || kind === 'unauthorized' || kind === 'forbidden') {
    return {
      code: String(status ?? 403),
      title: 'Access denied',
      message: 'The API did not accept this request.',
      action: 'home',
      actionLabel: 'Back to home',
      suggestions: true,
    }
  }

  const unreachable =
    kind === 'network' ||
    kind === 'timeout' ||
    status === 0 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    (status === null && !!input.message && NETWORK_PATTERN.test(input.message))

  if (unreachable) {
    return {
      code: status && status > 0 ? String(status) : 'Offline',
      title: 'Cannot reach the API',
      message: 'The data service did not respond.',
      help: COLD_START_HELP,
      action: 'retry',
      actionLabel: 'Retry',
      suggestions: false,
    }
  }

  if ((status !== null && status >= 500) || kind === 'server') {
    return {
      code: String(status ?? 500),
      title: 'Server error',
      message: 'Something went wrong on our side. Please try again.',
      action: 'retry',
      actionLabel: 'Try again',
      suggestions: false,
    }
  }

  return {
    code: status ? String(status) : 'Error',
    title: 'Something went wrong',
    message: 'An unexpected error occurred. Please try again.',
    action: 'retry',
    actionLabel: 'Try again',
    suggestions: false,
  }
}
