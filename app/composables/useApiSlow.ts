/**
 * Global count of API requests that have been pending longer than the slow threshold.
 * Drives the "API is waking up" notice.
 */
export const useApiSlow = () => {
  const count = useState('api-slow-count', () => 0)
  const isSlow = computed(() => count.value > 0)

  const hooks = {
    onSlow: () => {
      count.value++
    },
    onSettle: () => {
      count.value = Math.max(0, count.value - 1)
    },
  }

  return { count, isSlow, hooks }
}
