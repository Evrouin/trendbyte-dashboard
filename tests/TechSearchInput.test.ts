import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed, ref, watch, useId } from 'vue'

vi.stubGlobal('computed', computed)
vi.stubGlobal('ref', ref)
vi.stubGlobal('watch', watch)
vi.stubGlobal('useId', useId)

import TechSearchInput from '../app/components/TechSearchInput.vue'

const make = (props: Record<string, unknown> = {}) =>
  mount(TechSearchInput, {
    props: { modelValue: 'r', suggestions: ['React', 'Rust', 'Ruby'], label: 'Search', ...props },
    global: { stubs: { TechIcon: true } },
  })

describe('TechSearchInput', () => {
  it('exposes combobox semantics and opens on focus', async () => {
    const w = make()
    const input = w.find('input')
    expect(input.attributes('role')).toBe('combobox')
    expect(input.attributes('aria-expanded')).toBe('false')
    await input.trigger('focus')
    expect(input.attributes('aria-expanded')).toBe('true')
    expect(w.findAll('[role=option]')).toHaveLength(3)
  })

  it('moves through options with arrow keys and selects with Enter', async () => {
    const w = make()
    const input = w.find('input')
    await input.trigger('focus')
    await input.trigger('keydown', { key: 'ArrowDown' })
    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(w.findAll('[role=option]')[1]!.attributes('aria-selected')).toBe('true')
    await input.trigger('keydown', { key: 'Enter' })
    expect(w.emitted('select')![0]).toEqual(['Rust'])
  })

  it('selects the first suggestion on Enter when none is highlighted', async () => {
    const w = make()
    await w.find('input').trigger('focus')
    await w.find('input').trigger('keydown', { key: 'Enter' })
    expect(w.emitted('select')![0]).toEqual(['React'])
  })

  it('closes on Escape', async () => {
    const w = make()
    const input = w.find('input')
    await input.trigger('focus')
    await input.trigger('keydown', { key: 'Escape' })
    expect(w.find('[role=listbox]').exists()).toBe(false)
  })

  it('submits the typed text when there are no suggestions', async () => {
    const w = make({ suggestions: [], modelValue: 'zig' })
    await w.find('input').trigger('keydown', { key: 'Enter' })
    expect(w.emitted('submit')![0]).toEqual(['zig'])
  })
})
