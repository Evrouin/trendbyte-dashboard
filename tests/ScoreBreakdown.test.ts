import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ScoreBreakdown from '../app/components/ScoreBreakdown.vue'
import DataTable from '../app/components/DataTable.vue'

const make = (breakdown: unknown) =>
  mount(ScoreBreakdown, {
    props: { breakdown: breakdown as never },
    global: {
      components: { DataTable },
      stubs: { NuxtLink: { template: '<a :href="to"><slot /></a>', props: ['to'] } },
    },
  })

const FULL = {
  recent_mentions: 17,
  previous_mentions: 2,
  expected_weekly: 0.456,
  lift: 3.14159,
  diversity: 0.5,
  quality: 0.8,
  active_days: 5,
  sources: ['hn', 'reddit'],
  raw: 12,
}

describe('ScoreBreakdown', () => {
  it('renders the present keys as a table with a meaning column', () => {
    const w = make(FULL)
    const rows = w.findAll('[data-test=row]')
    expect(rows).toHaveLength(8)
    expect(w.find('table').exists()).toBe(true)
    expect(w.text()).toContain('Meaning')
    expect(rows[3]!.text()).toContain('3.14')
    expect(rows[7]!.text()).toContain('hn, reddit')
    expect(w.text()).not.toContain('12')
    expect(w.text()).not.toMatch(/undefined|null|NaN/)
  })

  it('shows only the keys that are present', () => {
    const w = make({ recent_mentions: 4, lift: 0 })
    expect(w.findAll('[data-test=row]')).toHaveLength(2)
  })

  it('renders nothing for null or an empty object', () => {
    expect(make(null).find('[data-test=breakdown]').exists()).toBe(false)
    expect(make({}).find('[data-test=breakdown]').exists()).toBe(false)
  })

  it('links to the formula and does not repeat it', () => {
    const w = make(FULL)
    expect(w.find('a').attributes('href')).toBe('/about#score')
    expect(w.text()).not.toMatch(/log2|exp\(/)
  })

  it('does not use a card or a collapsed panel', () => {
    const html = make(FULL).html()
    expect(html).not.toContain('glass-card')
    expect(html).not.toContain('<details')
  })
})
