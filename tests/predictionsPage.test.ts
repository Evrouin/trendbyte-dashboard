import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed, ref } from 'vue'

const predictions = ref<unknown[]>([])
const meta = ref({ base_rate: 0.1, as_of: '2026-03-10T00:00:00Z' })
const record = ref<unknown>(null)
const methodology = ref<unknown>({ labels: { horizon_days: 7 } })
const experimental = vi.hoisted(() => ({ value: false }))

vi.stubGlobal('useHead', vi.fn())
vi.stubGlobal('computed', computed)
vi.stubGlobal('onMounted', () => {})
vi.stubGlobal('useApiRequest', (key: string) => ({
  data: key === 'methodology' ? methodology : record,
}))
vi.mock('../app/stores/trends', () => ({
  trendsKeys: { predictions: () => 'p' },
  useTrendsStore: () => ({
    getPredictions: () => predictions.value,
    getPredictionsMeta: () => meta.value,
    errorFor: () => null,
    isLoading: () => false,
    fetchPredictions: vi.fn(),
  }),
}))
vi.mock('../app/utils/experimental', () => ({
  get PREDICTIONS_EXPERIMENTAL() {
    return experimental.value
  },
}))

import Page from '../app/pages/predictions.vue'
import PageHeader from '../app/components/PageHeader.vue'
import PredictionsTable from '../app/components/PredictionsTable.vue'
import DataTable from '../app/components/DataTable.vue'

const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const LoadingRegion = {
  props: ['loading', 'refreshing', 'error', 'empty', 'emptyMessage'],
  template: '<div><slot /></div>',
}
const make = () =>
  mount(Page, {
    global: {
      stubs: { NuxtLink, TechIcon: true, SkeletonTable: true, LoadingRegion },
      components: { PageHeader, PredictionsTable, DataTable },
    },
  })

beforeEach(() => {
  predictions.value = [
    {
      name: 'Bun',
      confidence: 0.3,
      confidence_label: 'high',
      source: 'model',
      model_version: 'trend:v2',
      reasons: [],
      signals: ['model'],
      url: '',
      predicted_at: '2026-03-09T00:00:00Z',
      rank: 1,
    },
  ]
  record.value = {
    models: [{ model_version: 'trend:v2', hits: 9, resolved: 40, precision: 0.225 }],
  }
  methodology.value = { labels: { horizon_days: 7 } }
  experimental.value = false
})

describe('predictions page', () => {
  it('puts the track record next to the claims, with a link to the full record', () => {
    const w = make()
    const evidence = w.find('[data-test=evidence]')
    expect(evidence.text()).toContain('trend:v2')
    expect(evidence.text()).toContain('9 of 40 resolved')
    expect(evidence.find('a').attributes('href')).toBe('/track-record')
    expect(w.find('[data-test=small-sample]').exists()).toBe(false)
  })

  it('warns about a small sample', () => {
    record.value = {
      models: [{ model_version: 'trend:v2', hits: 3, resolved: 12, precision: 0.25 }],
    }
    expect(make().find('[data-test=small-sample]').exists()).toBe(true)
  })

  it('takes the horizon from the API and omits it when unavailable', () => {
    expect(make().text()).toContain('in the next 7 days')
    methodology.value = null
    expect(make().text()).not.toMatch(/next \d+ days/)
  })

  it('shows the experimental note only when the flag is on, never per row', () => {
    expect(make().find('[data-test=experimental]').exists()).toBe(false)
    experimental.value = true
    const w = make()
    expect(w.findAll('[data-test=experimental]')).toHaveLength(1)
  })

  it('shows when the predictions were made and has no card grid or uppercase subheadings', () => {
    const w = make()
    expect(w.text()).toContain('Predictions from Mar 10, 2026 UTC')
    expect(w.html()).not.toContain('glass-card')
    expect(w.html()).not.toContain('uppercase text-text-secondary')
  })

  it('does not borrow the record of another model when the predictions come from a model without results', () => {
    record.value = {
      models: [{ model_version: 'rule:old', hits: 3, resolved: 20, precision: 0.15 }],
    }
    const text = make().find('[data-test=evidence]').text()
    expect(text).toContain('trend:v2')
    expect(text).toContain('no predictions have resolved yet')
    expect(text).not.toContain('3 of 20')
  })

  it('shows no record while there are no predictions, so it cannot change later', () => {
    predictions.value = []
    expect(make().find('[data-test=evidence]').exists()).toBe(false)
  })

  it('works without a track record by saying nothing has resolved', () => {
    record.value = null
    expect(make().find('[data-test=evidence]').text()).toContain('no predictions have resolved yet')
  })
})
