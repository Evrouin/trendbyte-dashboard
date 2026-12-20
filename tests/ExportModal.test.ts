import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed, ref, watch, nextTick, onBeforeUnmount } from 'vue'

vi.stubGlobal('computed', computed)
vi.stubGlobal('ref', ref)
vi.stubGlobal('watch', watch)
vi.stubGlobal('nextTick', nextTick)
vi.stubGlobal('onBeforeUnmount', onBeforeUnmount)
vi.stubGlobal('useRuntimeConfig', () => ({ public: { apiUrl: 'http://api' } }))

import ExportModal from '../app/components/ExportModal.vue'
import { useFocusTrap } from '../app/composables/useFocusTrap'
vi.stubGlobal('useFocusTrap', useFocusTrap)

const make = (modelValue: boolean) =>
  mount(ExportModal, {
    props: { modelValue },
    attachTo: document.body,
    global: { stubs: { Teleport: true, DateRangePicker: true } },
  })

describe('ExportModal', () => {
  it('is a labelled modal dialog', async () => {
    const w = make(true)
    const dialog = w.find('[role=dialog]')
    expect(dialog.attributes('aria-modal')).toBe('true')
    expect(dialog.attributes('aria-labelledby')).toBe('export-title')
    expect(w.find('#export-title').text()).toBe('Export Trends')
    expect(w.find('button[aria-label="Close export dialog"]').exists()).toBe(true)
    w.unmount()
  })

  it('closes on Escape and restores focus to the opener', async () => {
    const opener = document.createElement('button')
    document.body.appendChild(opener)
    opener.focus()

    const w = make(false)
    await w.setProps({ modelValue: true })
    await nextTick()
    await nextTick()
    expect(document.activeElement).not.toBe(opener)

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(w.emitted('update:modelValue')?.[0]).toEqual([false])

    await w.setProps({ modelValue: false })
    expect(document.activeElement).toBe(opener)
    w.unmount()
    opener.remove()
  })

  it('wraps Tab focus from the last control to the first', async () => {
    const w = make(false)
    await w.setProps({ modelValue: true })
    await nextTick()
    await nextTick()
    const buttons = Array.from(document.querySelectorAll<HTMLElement>('[role=dialog] button'))
    const last = buttons[buttons.length - 1]!
    last.focus()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', cancelable: true }))
    expect(document.activeElement).toBe(buttons[0])
    w.unmount()
  })
})
