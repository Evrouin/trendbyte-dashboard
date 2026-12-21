import { describe, it, expect } from 'vitest'
import { describeError } from '../app/utils/errorPage'

describe('describeError', () => {
  it('404 sends the user home with suggestions', () => {
    const e = describeError({ statusCode: 404 })
    expect(e.code).toBe('404')
    expect(e.action).toBe('home')
    expect(e.suggestions).toBe(true)
  })

  it('a normalized not-found error from the trend API keeps the 404 treatment', () => {
    const e = describeError({ statusCode: 404, data: { error: 'Trend not found' } })
    expect(e.code).toBe('404')
    expect(e.action).toBe('home')
  })

  it('500 offers a retry', () => {
    const e = describeError({ statusCode: 500 })
    expect(e).toMatchObject({ code: '500', action: 'retry', title: 'Server error' })
  })

  it('503, network and timeout map to API unreachable with cold start help', () => {
    for (const input of [{ statusCode: 503 }, { kind: 'network' }, { kind: 'timeout' }]) {
      const e = describeError(input)
      expect(e.title).toBe('Cannot reach the API')
      expect(e.help).toContain('30 seconds')
      expect(e.action).toBe('retry')
    }
  })

  it('detects fetch failures by message', () => {
    expect(describeError({ message: 'fetch failed' }).title).toBe('Cannot reach the API')
  })

  it('429 waits, using Retry-After clamped to 5-120s', () => {
    expect(describeError({ statusCode: 429, retryAfter: 20 })).toMatchObject({
      action: 'wait',
      waitSeconds: 20,
    })
    expect(describeError({ statusCode: 429, retryAfter: 1 }).waitSeconds).toBe(5)
    expect(describeError({ statusCode: 429, retryAfter: 9999 }).waitSeconds).toBe(120)
    expect(describeError({ statusCode: 429 }).waitSeconds).toBe(30)
  })

  it('401 and 403 map to access denied', () => {
    expect(describeError({ statusCode: 401 }).title).toBe('Access denied')
    expect(describeError({ kind: 'forbidden' }).title).toBe('Access denied')
  })

  it('falls back to a generic error', () => {
    expect(describeError({}).title).toBe('Something went wrong')
    expect(describeError({ statusCode: 418 }).code).toBe('418')
  })
})
