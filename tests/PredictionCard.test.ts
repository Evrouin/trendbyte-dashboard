import { describe, it, expect } from 'vitest'
import { PREDICTIONS_EXPERIMENTAL } from '../app/utils/experimental'
import { mount } from '@vue/test-utils'
import PredictionCard from '../app/components/PredictionCard.vue'
import type { Prediction } from '../app/types'

const stubs = {
  NuxtLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
  TechIcon: { template: '<i />' },
}

const base: Prediction = {
  name: 'Bun',
  confidence: 0.3,
  confidence_label: 'high',
  source: 'model',
  model_version: 'trend:v1',
  reasons: [],
  signals: ['model'],
  url: '',
  predicted_at: '2026-01-05T00:00:00Z',
}

const render = (p: Partial<Prediction>, props: Record<string, unknown> = {}) =>
  mount(PredictionCard, {
    props: { prediction: { ...base, ...p }, strength: 'high', baseRate: 0.1, ...props },
    global: { stubs },
  })

describe('PredictionCard', () => {
  it('renders no reasons list when reasons is empty', () => {
    expect(render({ reasons: [] }).find('[data-test=reasons]').exists()).toBe(false)
  })

  it('renders both reasons', () => {
    const w = render({ reasons: ['Mentions doubled', 'Seen on 3 sources'] })
    const items = w.findAll('[data-test=reasons] li')
    expect(items.map((i) => i.text())).toEqual(['Mentions doubled', 'Seen on 3 sources'])
  })

  it('renders a rule row without a model chip and without errors', () => {
    const w = render({
      source: 'rule',
      model_version: null,
      confidence: 0.6,
      confidence_label: undefined,
      reasons: undefined,
      signals: ['new_multi_source'],
    })
    expect(w.find('[data-test=model-chip]').exists()).toBe(false)
    expect(w.text()).toContain('New across multiple sources')
  })

  it('shows the model chip linking to the track record', () => {
    const chip = render({}).find('[data-test=model-chip]')
    expect(chip.text()).toBe('trend:v1')
    expect(chip.attributes('href')).toBe('/track-record')
  })

  it('shows times-the-usual-rate only with a base rate', () => {
    expect(render({}).find('[data-test=probability]').text()).toContain(
      'about 3.0 times the usual rate',
    )
    const w = render({}, { baseRate: null })
    expect(w.find('[data-test=probability]').text()).toBe('30%')
  })

  it('shows the Experimental tag only while the constant is on', () => {
    expect(render({}).find('[data-test=experimental-tag]').exists()).toBe(PREDICTIONS_EXPERIMENTAL)
  })

  it('uses a distinct class per strength', () => {
    const cls = (s: 'high' | 'medium' | 'low') =>
      render({}, { strength: s }).find('[data-test=strength-chip]').classes().join(' ')
    expect(new Set([cls('high'), cls('medium'), cls('low')]).size).toBe(3)
  })

  it('works in row variant', () => {
    const w = render({ reasons: ['x'] }, { variant: 'row' })
    expect(w.text()).toContain('Bun')
    expect(w.find('[data-test=reasons]').exists()).toBe(true)
  })
})
