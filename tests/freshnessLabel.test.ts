import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'

const data = ref<unknown>(null)
vi.stubGlobal('useNuxtData', () => ({ data }))

import { useFreshnessLabel } from '../app/composables/useFreshnessLabel'

const status = (mentions: string | null, trends: string | null) => ({
  datasets: { mentions: { last_at: mentions }, trends: { last_day: trends } },
})

describe('useFreshnessLabel', () => {
  it('is empty while the status is unknown', () => {
    data.value = null
    expect(useFreshnessLabel().value).toBe('')
  })

  it('says how long ago the older of the two datasets was updated', () => {
    const ago = new Date(Date.now() - 3 * 3_600_000).toISOString()
    data.value = status(ago, new Date(Date.now() - 1 * 3_600_000).toISOString())
    expect(useFreshnessLabel().value).toMatch(/^Updated 3 hours? ago$/)
  })

  it('is empty when a value is missing, so freshness is never overstated', () => {
    data.value = status(null, '2026-03-10')
    expect(useFreshnessLabel().value).toBe('')
  })
})
