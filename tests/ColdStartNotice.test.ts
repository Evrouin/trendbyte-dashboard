import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref, computed } from 'vue'

const count = ref(0)
vi.stubGlobal('useApiSlow', () => ({ count, isSlow: computed(() => count.value > 0) }))

import ColdStartNotice from '../app/components/ColdStartNotice.vue'

describe('ColdStartNotice', () => {
  it('appears while a request is slow and hides when it settles', async () => {
    const w = mount(ColdStartNotice, { global: { stubs: { Transition: false } } })
    expect(w.find('[role=status]').exists()).toBe(false)
    count.value = 1
    await w.vm.$nextTick()
    expect(w.find('[role=status]').text()).toContain('Booting up')
    count.value = 0
    await w.vm.$nextTick()
    expect(w.find('[role=status]').exists()).toBe(false)
  })
})
