import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PredictionsTable from '../app/components/PredictionsTable.vue'
import DataTable from '../app/components/DataTable.vue'

const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const pred = (over: Record<string, unknown> = {}) =>
  ({
    name: 'Bun',
    confidence: 0.3,
    confidence_label: 'high',
    source: 'model',
    model_version: 'trend:v2',
    reasons: ['Mentions tripled'],
    signals: ['model'],
    url: '',
    predicted_at: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    rank: 1,
    ...over,
  }) as never

const make = (predictions: unknown[], props: Record<string, unknown> = {}) =>
  mount(PredictionsTable, {
    props: { predictions: predictions as never, baseRate: 0.1, ...props },
    global: { stubs: { NuxtLink, TechIcon: true }, components: { DataTable } },
  })

describe('PredictionsTable', () => {
  it('shows strength, probability, the multiple of the base rate and the reasons', () => {
    const w = make([pred()])
    const row = w.find('[data-test=row]').text()
    expect(row).toContain('High')
    expect(row).toContain('30%')
    expect(row).toContain('3.0x')
    expect(row).toContain('Mentions tripled')
    expect(row).toContain('2 days ago')
  })

  it('has no strength column when no row has a label, and says it is ranked by probability', () => {
    const w = make([pred({ confidence_label: undefined })])
    expect(w.find('thead').text()).not.toContain('Strength')
    expect(w.find('caption').text()).toContain('Ranked by probability')
  })

  it('has no base rate column when the base rate is unknown', () => {
    const w = make([pred()], { baseRate: null })
    expect(w.find('thead').text()).not.toContain('Vs base rate')
  })

  it('names the shared model in the caption and adds a model column only when versions differ', () => {
    const same = make([pred(), pred({ name: 'Zig' })])
    expect(same.find('caption').text()).toContain('model trend:v2')
    expect(same.find('thead').text()).not.toContain('Model')
    const mixed = make([pred(), pred({ name: 'Zig', model_version: 'rule:x' })])
    expect(mixed.find('thead').text()).toContain('Model')
  })

  it('compact mode drops dates and reasons', () => {
    const w = make([pred()], { compact: true })
    expect(w.find('thead').text()).not.toContain('Why')
    expect(w.find('thead').text()).not.toContain('Predicted')
  })

  it('is a real table with sortable headers, no chips and no card layout', () => {
    const w = make([pred(), pred({ name: 'Zig', confidence: 0.1, rank: 2 })])
    expect(w.find('table').exists()).toBe(true)
    expect(w.findAll('th button').length).toBeGreaterThanOrEqual(3)
    const html = w.html()
    expect(html).not.toContain('glass-card')
    expect(html).not.toContain('rounded-full')
    expect(html).not.toContain('display: contents')
  })

  it('sorts by probability on request', async () => {
    const w = make([
      pred({ name: 'A', confidence: 0.1, rank: 1 }),
      pred({ name: 'B', confidence: 0.3, rank: 2 }),
    ])
    const probBtn = w.findAll('th button').find((b) => b.text().includes('Probability'))!
    await probBtn.trigger('click')
    expect(w.findAll('[data-test=row]').map((r) => r.find('a').text())).toEqual(['B', 'A'])
  })
})
