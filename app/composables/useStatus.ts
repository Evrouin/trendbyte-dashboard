import type { StatusResponse } from '~/types'

/** /api/status is cached for 60 s server-side, so polling faster gives nothing new. */
export const STATUS_REFRESH_MS = 5 * 60_000
const MIN_REFRESH_MS = 60_000

/**
 * Backend freshness. Never shows an error: when the request fails, `status` stays
 * empty (or keeps the last good value) and the freshness UI renders nothing.
 * Call once (in the layout) and pass `status` down.
 */
export function useStatus(intervalMs: number = STATUS_REFRESH_MS) {
  const { data, refresh } = useApiRequest<StatusResponse>('status', '/api/status')
  const status = computed<StatusResponse | null>(() => data.value ?? null)

  let timer: ReturnType<typeof setInterval> | undefined
  onMounted(() => {
    timer = setInterval(
      () => {
        void Promise.resolve(refresh()).catch(() => {})
      },
      Math.max(intervalMs, MIN_REFRESH_MS),
    )
  })
  onBeforeUnmount(() => {
    if (timer) clearInterval(timer)
  })

  return { status }
}
