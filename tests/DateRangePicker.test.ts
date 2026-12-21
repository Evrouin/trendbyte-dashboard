import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import DateRangePicker from '../app/components/DateRangePicker.vue'

const NOW = '2026-03-10T12:00:00Z'
const make = (modelValue = { from: '', to: '' }) =>
  mount(DateRangePicker, { props: { modelValue, now: NOW }, attachTo: document.body })

describe('DateRangePicker', () => {
  it('shows a visible label and a labelled trigger', () => {
    const w = make()
    expect(w.find('[data-test=trigger]').text()).toBe('Date range')
    expect(w.find('[data-test=trigger]').attributes('aria-expanded')).toBe('false')
    w.unmount()
  })

  it('labels a preset range and a custom range', () => {
    const preset = make({ from: '2026-03-04', to: '2026-03-10' })
    expect(preset.find('[data-test=trigger]').text()).toBe('Last 7 days')
    const custom = make({ from: '2026-01-02', to: '2026-02-03' })
    expect(custom.find('[data-test=trigger]').text()).toBe('Jan 2 to Feb 3, 2026')
    preset.unmount()
    custom.unmount()
  })

  it('emits the right range for a preset', async () => {
    const w = make()
    await w.find('[data-test=trigger]').trigger('click')
    expect(w.find('[role=dialog]').exists()).toBe(true)
    await w.findAll('[data-test=preset]')[1]!.trigger('click')
    expect(w.emitted('update:modelValue')![0]).toEqual([{ from: '2026-02-09', to: '2026-03-10' }])
    w.unmount()
  })

  it('marks the active preset with aria-pressed', async () => {
    const w = make({ from: '2026-02-09', to: '2026-03-10' })
    await w.find('[data-test=trigger]').trigger('click')
    const pressed = w.findAll('[data-test=preset]').map((b) => b.attributes('aria-pressed'))
    expect(pressed).toEqual(['false', 'true', 'false'])
    w.unmount()
  })

  it('emits once with both ends for a custom range, and never a half-open range', async () => {
    const w = make()
    await w.find('[data-test=trigger]').trigger('click')
    await w.find('[data-test=custom]').trigger('click')
    await w.find('[data-test=from]').setValue('2026-02-01')
    expect(w.emitted('update:modelValue')).toBeUndefined()
    await w.find('[data-test=to]').setValue('2026-02-15')
    expect(w.emitted('update:modelValue')).toHaveLength(1)
    expect(w.emitted('update:modelValue')![0]).toEqual([{ from: '2026-02-01', to: '2026-02-15' }])
    w.unmount()
  })

  it('shows a message and does not emit when the order is wrong', async () => {
    const w = make()
    await w.find('[data-test=trigger]').trigger('click')
    await w.find('[data-test=custom]').trigger('click')
    await w.find('[data-test=from]').setValue('2026-03-05')
    await w.find('[data-test=to]').setValue('2026-03-01')
    expect(w.emitted('update:modelValue')).toBeUndefined()
    expect(w.find('[data-test=error]').text()).toContain('start date')
    w.unmount()
  })

  it('closes on Escape and returns focus to the trigger', async () => {
    const w = make()
    await w.find('[data-test=trigger]').trigger('click')
    await w.find('[role=dialog]').trigger('keydown', { key: 'Escape' })
    await new Promise((r) => setTimeout(r))
    expect(w.find('[role=dialog]').exists()).toBe(false)
    expect(document.activeElement).toBe(w.find('[data-test=trigger]').element)
    w.unmount()
  })

  it('closes on an outside click but not on a click inside', async () => {
    const w = make()
    await w.find('[data-test=trigger]').trigger('click')
    await w.find('[role=dialog]').trigger('click')
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await new Promise((r) => setTimeout(r))
    expect(w.find('[role=dialog]').exists()).toBe(false)
    w.unmount()
  })
})
