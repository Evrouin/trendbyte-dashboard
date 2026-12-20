import { signRequest } from '~/utils/hmac'

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()
  const apiUrl = config.public.apiUrl as string
  const secret = config.public.hmacSecret as string
  let lastRateLimitToast = 0

  globalThis.$fetch = $fetch.create({
    async onRequest({ request, options }) {
      const url = typeof request === 'string' ? request : request.toString()
      if (!url.startsWith(apiUrl)) return

      const pathname = new URL(url).pathname
      const method = ((options.method as string) || 'GET').toUpperCase()
      const { signature, timestamp } = await signRequest(method, pathname, secret)

      options.headers.set('X-Signature', signature)
      options.headers.set('X-Timestamp', timestamp)
    },
    onResponseError({ response }) {
      // Pages show their own error state after retries, so only rate limiting is surfaced
      // here (once per 10s), since the user can act on it.
      if (
        import.meta.client &&
        response.status === 429 &&
        Date.now() - lastRateLimitToast > 10_000
      ) {
        lastRateLimitToast = Date.now()
        useToast().error('Rate limited. Retrying shortly.')
      }
    },
  })
})
