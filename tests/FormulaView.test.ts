import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import FormulaView from '../app/components/FormulaView.vue'

const REAL_FORMULA =
  'For each approved technology, compare its discussion mentions in the last 7 days (r) with its weekly average over the 28 days before that (baseline b). The baseline is rescaled by how much total volume across all technologies changed, so a general increase in collection does not count as growth. lift = log2((r + 2) / (b + 2)). volume = r / (r + 5), which discounts small counts. diversity = 0.5 + 0.5 * min(sources, 3) / 3. quality = 0.5 + 0.5 * the mentions-weighted mean of the per-source score percentile. raw = max(lift, 0) * volume * diversity * quality, and score = 100 * (1 - exp(-raw / 1.5)), a number from 0 to 100. A technology is scored only with at least 5 mentions in the last 7 days on at least 2 different days. Growth % compares the last 7 days with the 7 days before, capped at +/-999.'

const render = (text: string) => mount(FormulaView, { props: { text } })

describe('FormulaView', () => {
  it('renders six numbered equations with accessible labels', () => {
    const w = render(REAL_FORMULA)
    const eqs = w.findAll('[role=math]')
    expect(eqs).toHaveLength(6)
    expect(w.findAll('.eq-number').map((n) => n.text())).toEqual([
      '(1)',
      '(2)',
      '(3)',
      '(4)',
      '(5)',
      '(6)',
    ])
    expect(eqs[1]!.attributes('aria-label')).toBe('volume = r / (r + 5)')
  })

  it('renders prose paragraphs and notes', () => {
    const w = render(REAL_FORMULA)
    expect(w.findAll('[data-test=formula-prose]')).toHaveLength(4)
    expect(w.text()).toContain('which discounts small counts')
    expect(w.text()).toContain('a number from 0 to 100')
  })

  it('renders a stacked fraction for volume', () => {
    const volume = render(REAL_FORMULA).findAll('[role=math]')[1]!
    const frac = volume.find('.mm-frac')
    expect(frac.exists()).toBe(true)
    expect(frac.find('.mm-num-part').text()).toBe('r')
    expect(frac.find('.mm-den-part').text()).toBe('r+5')
  })

  it('drops redundant parentheses and types log with a subscript', () => {
    const lift = render(REAL_FORMULA).findAll('[role=math]')[0]!
    expect(lift.find('.mm-fn sub').text()).toBe('2')
    expect(lift.find('.mm-num-part').text()).toBe('r+2')
  })

  it('shows the raw text for an unparseable equation', () => {
    const w = render(REAL_FORMULA)
    const raw = w.findAll('[data-test=formula-raw]')
    expect(raw).toHaveLength(1)
    expect(raw[0]!.text()).toContain('the mentions-weighted mean')
    expect(w.findAll('[role=math]')[3]!.attributes('aria-label')).toMatch(/^quality = /)
  })

  it('does not use v-html', () => {
    const src = import.meta.glob('../app/components/{FormulaView,MathNode}.vue', {
      query: '?raw',
      import: 'default',
      eager: true,
    })
    for (const text of Object.values(src)) expect(text as string).not.toContain('v-html')
  })

  it('escapes markup in the source text', () => {
    const w = render('x = <b>1</b>')
    expect(w.find('b').exists()).toBe(false)
    expect(w.find('[data-test=formula-raw]').text()).toContain('<b>')
  })

  it('renders nothing but an empty container for empty text', () => {
    expect(render('').findAll('[role=math]')).toHaveLength(0)
  })
})
