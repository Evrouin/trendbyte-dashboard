import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import DataTable from '../app/components/DataTable.vue'

const columns = [
  { key: 'name', label: 'Name', sortable: true },
  { key: 'score', label: 'Score', numeric: true, sortable: true },
  { key: 'src', label: 'Sources', hideBelow: 'md' as const },
]
const rows = [
  { name: 'React', score: 80, src: 'a, b' },
  { name: 'Vue', score: 60, src: null },
]

const make = (props = {}) =>
  mount(DataTable, { props: { columns, rows, rowKey: 'name', ...props } })

describe('DataTable', () => {
  it('renders rows, caption and n/a for empty cells', () => {
    const w = make({ caption: 'Scores are 0-100.' })
    expect(w.findAll('[data-test=row]')).toHaveLength(2)
    expect(w.find('caption').text()).toBe('Scores are 0-100.')
    expect(w.text()).toContain('n/a')
  })

  it('marks numeric columns and hides columns below a breakpoint', () => {
    const w = make()
    expect(w.findAll('th')[1]!.classes()).toContain('num')
    expect(w.findAll('th')[2]!.classes()).toContain('hidden')
    expect(w.findAll('td')[2]!.classes()).toContain('md:table-cell')
  })

  it('renders real sort buttons and reports aria-sort', () => {
    const w = make({ sort: 'score', dir: 'desc' })
    const ths = w.findAll('th')
    expect(ths[0]!.find('button').exists()).toBe(true)
    expect(ths[0]!.attributes('aria-sort')).toBe('none')
    expect(ths[1]!.attributes('aria-sort')).toBe('descending')
    expect(ths[2]!.find('button').exists()).toBe(false)
  })

  it('sorts numbers high to low first, text A to Z first, then flips', async () => {
    const w = make({ sort: 'name', dir: 'asc' })
    await w.findAll('th')[1]!.find('button').trigger('click')
    expect(w.emitted('update:sort')![0]).toEqual(['score'])
    expect(w.emitted('update:dir')![0]).toEqual(['desc'])

    await w.findAll('th')[0]!.find('button').trigger('click')
    expect(w.emitted('update:dir')!.at(-1)).toEqual(['desc'])
  })

  it('renders cell slots and the empty slot', () => {
    const w = mount(DataTable, {
      props: { columns, rows: [], rowKey: 'name' },
      slots: { empty: '<p data-test="none">Nothing here</p>' },
    })
    expect(w.find('[data-test=none]').exists()).toBe(true)
    const w2 = mount(DataTable, {
      props: { columns, rows, rowKey: 'name' },
      slots: { 'cell-name': '<template #cell-name="{ value }"><b>{{ value }}!</b></template>' },
    })
    expect(w2.text()).toContain('React')
  })

  it('is the positioned parent of its contents, so screen reader text cannot escape the scroll box', () => {
    const w = make({ stickyHeader: true })
    const root = w.element as HTMLElement
    expect(root.classList.contains('relative')).toBe(true)
    expect(root.classList.contains('doc-table-scroll')).toBe(true)
  })
})
