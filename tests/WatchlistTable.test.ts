import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import WatchlistTable from '../app/components/WatchlistTable.vue'
import type { WatchlistRow } from '../app/utils/watchlist'

const row = (over: Partial<WatchlistRow>): WatchlistRow => ({
  name: 'React',
  status: 'ok',
  score: 70,
  change: 5,
  growth: 10,
  mentions: 1500,
  phase: 'rising',
  history: [60, 65, 70],
  updated: null,
  ...over,
})

const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const make = (rows: WatchlistRow[]) =>
  mount(WatchlistTable, {
    props: { rows },
    global: { stubs: { NuxtLink, TechIcon: true } },
  })

describe('WatchlistTable', () => {
  it('renders one row per technology with formatted figures', () => {
    const w = make([row({}), row({ name: 'Vue', growth: -4, mentions: 20 })])
    expect(w.findAll('[data-test=row]')).toHaveLength(2)
    expect(w.text()).toContain('1,500')
    expect(w.text()).toContain('Rising')
  })

  it('sorts by growth, highest first, by default', () => {
    const w = make([row({ name: 'Low', growth: -5 }), row({ name: 'High', growth: 40 })])
    const names = w.findAll('[data-test=row]').map((r) => r.find('a').text())
    expect(names).toEqual(['High', 'Low'])
  })

  it('shows the phase from the API even when growth disagrees', () => {
    const w = make([row({ growth: 50, phase: 'peaking' })])
    expect(w.text()).toContain('Peaking')
  })

  it('shows failed and not-found rows in place, with n/a for the figures', async () => {
    const w = make([
      row({ name: 'Broken', status: 'error', score: null, growth: null, phase: null, history: [] }),
      row({
        name: 'Ghost',
        status: 'notFound',
        score: null,
        growth: null,
        phase: null,
        history: [],
      }),
    ])
    expect(w.find('[data-test=row-error]').text()).toContain('Could not load')
    expect(w.find('[data-test=row-notfound]').text()).toContain('No data yet')
    expect(w.text()).toContain('n/a')
    await w.find('[data-test=row-error] button').trigger('click')
    expect(w.emitted('retry')![0]).toEqual(['Broken'])
  })

  it('emits remove with an accessible button name, and has no control inside a link', async () => {
    const w = make([row({})])
    const btn = w.find('[data-test=remove]')
    expect(btn.text()).toContain('Remove')
    expect(btn.find('.sr-only').text()).toBe('React')
    await btn.trigger('click')
    expect(w.emitted('remove')![0]).toEqual(['React'])
    expect(w.find('a button').exists()).toBe(false)
  })

  it('has sortable headers as real buttons', () => {
    const w = make([row({})])
    expect(w.findAll('th button').length).toBeGreaterThan(3)
  })
})
