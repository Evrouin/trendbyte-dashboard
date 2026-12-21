import { computed, toValue, type MaybeRef } from 'vue'
import { useTrendDetails } from './useTrendDetails'

/** One technology's detail, backed by the same shared cache as `useTrendDetails`. */
export function useTrendDetail(name: MaybeRef<string>) {
  const { entries, retry } = useTrendDetails(computed(() => (toValue(name) ? [toValue(name)] : [])))
  const entry = computed(() => entries.value[toValue(name)] ?? null)
  return {
    data: computed(() => entry.value?.data ?? null),
    status: computed(() => entry.value?.status ?? 'idle'),
    error: computed(() => entry.value?.error ?? null),
    retry: () => retry(toValue(name)),
  }
}
