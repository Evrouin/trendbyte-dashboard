/**
 * Requests go to this site's own /api proxy, which signs them on the server. The only job left
 * here is telling the user about rate limiting, since they can act on it.
 */
export default defineNuxtPlugin(() => {
  let lastRateLimitToast = 0

  globalThis.$fetch = $fetch.create({
    onResponseError({ response }) {
      // Pages show their own error state after retries, so only rate limiting is surfaced
      // here (once per 10s).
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
