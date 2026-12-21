import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import TrackRecordView from '../app/components/TrackRecordView.vue'
import {
  formatHitCounts,
  formatLift,
  formatRatio,
  weeklyChartSeries,
} from '../app/utils/trackRecord'
import type { TrackRecordResponse } from '../app/types'

const BarChart = {
  props: ['labels', 'values', 'title'],
  template: '<div data-test="chart" :aria-label="title" />',
}

const base: TrackRecordResponse = {
  generated_at: '2026-12-30T00:00:00Z',
  days: 90,
  models: [],
  recent: [],
  pending: 7,
  definition: 'DEFINITION FROM API',
}

const render = (data: TrackRecordResponse) =>
  mount(TrackRecordView, { props: { data }, global: { stubs: { BarChart } } })

describe('trackRecord utils', () => {
  it('formats counts with the percentage', () => {
    expect(formatHitCounts(3, 12, 0.25)).toBe('3 of 12 resolved, 25%')
  })
  it('derives the percentage from counts when precision is null', () => {
    expect(formatHitCounts(1, 4, null)).toBe('1 of 4 resolved, 25%')
    expect(formatHitCounts(0, 0, null)).toBe('0 of 0 resolved, n/a')
  })
  it('returns n/a for null, undefined and NaN', () => {
    for (const v of [null, undefined, NaN]) {
      expect(formatRatio(v)).toBe('n/a')
      expect(formatLift(v)).toBe('n/a')
    }
  })
  it('formats lift and ratios', () => {
    expect(formatLift(2.5)).toBe('2.5x')
    expect(formatRatio(0)).toBe('0%')
  })
  it('builds weekly series with 0 for null precision', () => {
    expect(
      weeklyChartSeries([
        { week: '2026-12-21', precision: 0.5 },
        { week: '2026-12-28', precision: null },
      ]),
    ).toEqual({ labels: ['2026-12-21', '2026-12-28'], values: [50, 0] })
  })
})

describe('TrackRecordView', () => {
  it('shows the empty state and pending count when models is empty', () => {
    const w = render(base)
    expect(w.find('[data-test=empty]').text()).toBe(
      'No predictions have resolved yet. Predictions take 7 days to resolve.',
    )
    expect(w.find('[data-test=pending]').text()).toContain('7')
  })

  it('renders n/a for null base_rate and lift, never NaN or null', () => {
    const w = render({
      ...base,
      models: [
        {
          model_version: 'trend:v1',
          resolved: 12,
          hits: 3,
          precision: 0.25,
          base_rate: null,
          lift: null,
          weekly: [{ week: '2026-12-28', resolved: 12, hits: 3, precision: 0.25 }],
        },
      ],
      recent: [
        {
          name: 'Bun',
          model_version: 'trend:v1',
          confidence: 0.7,
          predicted_at: '2026-12-21',
          outcome: 'trended',
          hit: true,
        },
        {
          name: 'Deno',
          model_version: 'trend:v1',
          confidence: 0.5,
          predicted_at: '2026-12-21',
          outcome: 'not_trended',
          hit: false,
        },
      ],
    })
    const text = w.text()
    expect(text).toContain('n/a')
    expect(text).toContain('3 of 12 resolved, 25%')
    expect(text).not.toContain('NaN')
    expect(text).not.toContain('null')
    expect(w.find('[data-test=chart]').exists()).toBe(true)
    const rows = w.findAll('[data-test=recent]')
    expect(rows[0]!.text()).toContain('Hit')
    expect(rows[1]!.text()).toContain('Miss')
  })

  it('renders the definition from the response', () => {
    const w = render({ ...base, definition: 'Custom definition text' })
    expect(w.find('[data-test=definition]').text()).toBe('Custom definition text')
  })
})
