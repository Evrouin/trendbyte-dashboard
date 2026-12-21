import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import sample from './fixtures/methodology.json'
import AboutContent from '../app/components/AboutContent.vue'
import PageToc from '../app/components/PageToc.vue'
import DocSection from '../app/components/DocSection.vue'
import type { MethodologyResponse } from '../app/types'

const data = sample as unknown as MethodologyResponse

const FormulaView = {
  props: ['text'],
  template: '<div data-test="formula">{{ text }}</div>',
}

const mountIt = (d: MethodologyResponse = data) =>
  mount(AboutContent, {
    props: { data: d },
    global: { components: { DocSection, FormulaView, PageToc } },
  })

describe('AboutContent', () => {
  it('renders four numbered sections with ids', () => {
    const w = mountIt()
    const sections = w.findAll('section.doc-section')
    expect(sections.map((s) => s.attributes('id'))).toEqual([
      'score',
      'predictions',
      'sources',
      'coverage',
    ])
    expect(sections.map((s) => s.find('span').text())).toEqual(['1', '2', '3', '4'])
  })

  it('passes the formula to FormulaView', () => {
    const w = mountIt()
    expect(w.findComponent(FormulaView).props('text')).toBe(data.score.formula)
  })

  it('renders the benchmark with one model row and every baseline', () => {
    const w = mountIt()
    expect(w.findAll('[data-test=benchmark-model]')).toHaveLength(1)
    expect(w.findAll('[data-test=benchmark-baseline]')).toHaveLength(
      Object.keys(data.predictions.baselines).length,
    )
    expect(w.findAll('[data-test=supporting] tbody tr')).toHaveLength(2)
  })

  it('shows n/a for null baseline values and never null, NaN or undefined', () => {
    const d = structuredClone(data)
    for (const b of Object.values(d.predictions.baselines)) {
      b.pr_auc = null
      b.roc_auc = null
    }
    const w = mountIt(d)
    for (const row of w.findAll('[data-test=benchmark-baseline]')) {
      const cells = row.findAll('td').map((c) => c.text())
      expect(cells[1]).toBe('n/a')
      expect(cells[3]).toBe('n/a')
    }
    expect(w.text()).not.toMatch(/\bnull\b|NaN|undefined/)
    expect(mountIt().text()).not.toMatch(/\bnull\b|NaN|undefined/)
  })

  it('sorts sources by mentions descending and marks empty ones', () => {
    const w = mountIt()
    const rows = w.findAll('[data-test=source-row]')
    const counts = rows.map((r) => Number(r.findAll('td').at(-1)!.text().replace(/,/g, '')))
    expect(counts).toEqual([...counts].sort((a, b) => b - a))
    expect(rows.at(-1)!.text()).toContain('No data yet')
  })

  it('shows the hit definition from the response', () => {
    const w = mountIt()
    expect(w.text()).toContain('What counts as a hit')
    expect(w.text()).toContain(data.labels.hit)
  })

  it('renders review counts and process text', () => {
    const w = mountIt()
    expect(w.find('[data-test=review-bar]').attributes('aria-label')).toContain('Approved 553')
    expect(w.text()).toContain(data.review.process)
  })
})
