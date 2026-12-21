import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed, ref, watch } from 'vue'

vi.stubGlobal('computed', computed)
vi.stubGlobal('ref', ref)
vi.stubGlobal('watch', watch)
vi.stubGlobal('useId', () => 'id-1')

import CompareSelection from '../app/components/CompareSelection.vue'
import CompareTable from '../app/components/CompareTable.vue'
import SegmentedControl from '../app/components/SegmentedControl.vue'
import TechSearchInput from '../app/components/TechSearchInput.vue'
import Delta from '../app/components/Delta.vue'
import type { CompareRow } from '../app/utils/compare'

const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const ALL = ['React', 'Vue', 'Rust', 'Go', 'Zig', 'Elm']

const selection = (names: string[]) =>
  mount(CompareSelection, {
    props: { names, allNames: ALL, suggested: ['React', 'Go'] },
    global: { components: { TechSearchInput } },
  })

describe('CompareSelection', () => {
  it('shows a counter and removable chips with a name for the button', async () => {
    const w = selection(['React', 'Vue'])
    expect(w.find('[data-test=counter]').text()).toBe('2 of 5 selected')
    expect(w.findAll('[data-test=chip]')).toHaveLength(2)
    const remove = w.findAll('[data-test=remove]')[1]!
    expect(remove.attributes('aria-label')).toBe('Remove Vue')
    await remove.trigger('click')
    expect(w.emitted('remove')![0]).toEqual(['Vue'])
  })

  it('moves focus to the search box and says what was removed', async () => {
    const w = mount(CompareSelection, {
      props: { names: ['React', 'Vue'], allNames: ALL, suggested: [] },
      global: { components: { TechSearchInput } },
      attachTo: document.body,
    })
    await w.findAll('[data-test=remove]')[0]!.trigger('click')
    await w.vm.$nextTick()
    expect(document.activeElement).toBe(w.find('input').element)
    expect(w.find('[data-test=status]').text()).toBe('Removed React.')
    w.unmount()
  })

  it('refuses typed names when the technology list has not loaded', async () => {
    const w = mount(CompareSelection, {
      props: { names: [], allNames: [], suggested: [] },
      global: { components: { TechSearchInput } },
    })
    await w.find('input').setValue('anything')
    await w.find('input').trigger('keydown', { key: 'Enter' })
    expect(w.emitted('add')).toBeUndefined()
    expect(w.find('[data-test=status]').text()).toContain('not available')
  })

  it('offers Clear all only with more than one chip', async () => {
    expect(selection(['React']).find('[data-test=clear]').exists()).toBe(false)
    const w = selection(['React', 'Vue'])
    await w.find('[data-test=clear]').trigger('click')
    expect(w.emitted('clear')).toHaveLength(1)
  })

  it('adds an exact typed name with its canonical spelling', async () => {
    const w = selection([])
    const input = w.find('input')
    await input.setValue('rust')
    await input.trigger('keydown', { key: 'Enter' })
    expect(w.emitted('add')![0]).toEqual(['Rust'])
  })

  it('does not add a typo, a duplicate, or a sixth technology, and says why', async () => {
    const typo = selection([])
    await typo.find('input').setValue('reactt')
    await typo.find('input').trigger('keydown', { key: 'Enter' })
    expect(typo.emitted('add')).toBeUndefined()
    expect(typo.find('[data-test=status]').text()).toContain('not a tracked technology')

    const dup = selection(['React'])
    await dup.find('input').setValue('react')
    await dup.find('input').trigger('keydown', { key: 'Enter' })
    expect(dup.find('[data-test=status]').text()).toContain('already selected')

    const full = selection(['React', 'Vue', 'Rust', 'Go', 'Zig'])
    await full.find('input').setValue('Elm')
    await full.find('input').trigger('keydown', { key: 'Enter' })
    expect(full.emitted('add')).toBeUndefined()
    expect(full.find('[data-test=status]').text()).toContain('up to 5')
  })

  it('suggests top technologies when nothing is selected', async () => {
    const w = selection([])
    await w.findAll('[data-test=suggested]')[1]!.trigger('click')
    expect(w.emitted('add')![0]).toEqual(['Go'])
  })

  it('gives each chip a different line style', () => {
    const w = selection(['React', 'Vue', 'Rust'])
    const dashes = w
      .findAll('[data-test=chip] line')
      .map((l) => l.attributes('stroke-dasharray') ?? '')
    expect(new Set(dashes).size).toBe(3)
  })
})

const row = (over: Partial<CompareRow>): CompareRow => ({
  name: 'React',
  status: 'ok',
  score: 70,
  change: 4,
  growth: 8,
  mentions: 1000,
  sources: 3,
  phase: 'rising',
  ...over,
})

describe('CompareTable', () => {
  const make = (rows: CompareRow[]) =>
    mount(CompareTable, {
      props: { rows, order: rows.map((r) => r.name), caption: 'over the last 30 days' },
      global: { stubs: { NuxtLink, TechIcon: true }, components: { Delta } },
    })

  it('renders figures, a text alternative caption and sortable headers', () => {
    const w = make([row({}), row({ name: 'Vue', score: 50 })])
    expect(w.find('caption').text()).toContain('over the last 30 days')
    expect(w.findAll('th button').length).toBeGreaterThan(3)
    const names = w.findAll('[data-test=row]').map((r) => r.find('a').text())
    expect(names).toEqual(['React', 'Vue'])
  })

  it('keeps failed rows in place with retry and remove', async () => {
    const w = make([
      row({ name: 'Broken', status: 'error', score: null, growth: null, phase: null }),
      row({ name: 'Ghost', status: 'notFound', score: null, growth: null, phase: null }),
    ])
    expect(w.find('[data-test=row-error]').text()).toContain('No data')
    expect(w.find('[data-test=row-notfound]').text()).toContain('No data')
    await w.find('[data-test=row-error] button').trigger('click')
    expect(w.emitted('retry')![0]).toEqual(['Broken'])
    await w.findAll('[data-test=remove-row]')[0]!.trigger('click')
    expect(w.emitted('remove')![0]).toEqual(['Broken'])
  })
})

describe('SegmentedControl', () => {
  it('marks the active option and emits the new one', async () => {
    const w = mount(SegmentedControl, {
      props: {
        groupLabel: 'Range',
        modelValue: '30',
        options: [
          { value: '30', label: '30 days' },
          { value: 'all', label: 'All' },
        ],
      },
    })
    const segs = w.findAll('[data-test=segment]')
    expect(segs.map((s) => s.attributes('aria-pressed'))).toEqual(['true', 'false'])
    await segs[1]!.trigger('click')
    expect(w.emitted('update:modelValue')![0]).toEqual(['all'])
    expect(w.attributes('aria-label')).toBe('Range')
  })
})
