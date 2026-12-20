import type { ApiRequestOptions } from '~/utils/apiRequest'

type Getter<T> = T | Ref<T> | (() => T)

export interface UseApiRequestOptions extends Omit<ApiRequestOptions, 'params' | 'fetcher'> {
  params?: Getter<Record<string, unknown> | undefined>
  /**
   * Fetch during SSR. Defaults to false so a cold API never blocks the HTML response;
   * the page renders a skeleton and the browser fetches the data.
   */
  server?: boolean
  /** Extra sources that should trigger a refetch. */
  watch?: (Ref<unknown> | (() => unknown))[]
}

/**
 * Non-blocking API request with timeout, retry, slow detection and normalized errors.
 * `path` is relative to the API base URL, e.g. `/api/stats`.
 */
export function useApiRequest<T>(
  key: string,
  path: Getter<string>,
  options: UseApiRequestOptions = {},
) {
  const config = useRuntimeConfig()
  const globalSlow = useApiSlow()
  const slow = ref(false)
  const { params, server = false, watch: extraWatch = [], ...requestOptions } = options

  const asyncData = useAsyncData<T>(
    key,
    () =>
      apiRequest<T>(`${config.public.apiUrl}${toValue(path)}`, {
        ...requestOptions,
        params: toValue(params),
        onSlow: () => {
          slow.value = true
          globalSlow.hooks.onSlow()
        },
        onSettle: () => {
          slow.value = false
          globalSlow.hooks.onSettle()
        },
      }),
    {
      lazy: true,
      server,
      watch: [() => toValue(path), () => toValue(params), ...extraWatch],
    },
  )

  const { data, status, refresh } = asyncData
  const error = computed(() =>
    asyncData.error.value ? normalizeApiError(asyncData.error.value) : null,
  )
  const hasData = computed(() => data.value !== undefined && data.value !== null)
  /** True until the first result (or error) arrives. */
  const loading = computed(
    () => (status.value === 'idle' || status.value === 'pending') && !hasData.value,
  )
  /** True while refetching with data already on screen. */
  const refreshing = computed(() => status.value === 'pending' && hasData.value)

  return {
    data,
    error,
    status,
    loading,
    refreshing,
    slow,
    refresh: () => refresh(),
    retry: () => refresh(),
  }
}
