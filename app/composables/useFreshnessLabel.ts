import { computed } from 'vue'
import type { StatusResponse } from '../types'
import { oldestUpdate, timeAgo } from '../utils/freshness'

/**
 * "Updated 3 hours ago", or an empty string while unknown. It reads the status the layout already
 * loads, so any page can show it without a second request or timer.
 */
export function useFreshnessLabel() {
  const { data } = useNuxtData<StatusResponse | null>('status')
  return computed(() => {
    const ago = timeAgo(oldestUpdate(data.value))
    return ago ? `Updated ${ago}` : ''
  })
}
