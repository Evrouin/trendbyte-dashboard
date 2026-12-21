import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed } from 'vue'
import { formatMetric, formatAboutDate, modelMetricRows, baselineRows } from '../app/utils/aboutData'
import type { MethodologyResponse } from '../app/types'

// Auto-imported in Nuxt; stub for the isolated component test.
;(globalThis as Record<string, unknown>).computed = computed

import AboutContent from '../app/components/AboutContent.vue'

const response: MethodologyResponse = {
  score: {
    version: 2,
    name: 'Emergence score',
    formula: 'FORMULA-FROM-API a + b',
    constants: { recent_days: 7, scale: 12.5 },
  },
  labels: { horizon_days: 7, hit: 'HIT-TEXT', trend_model_labels: { A: 'LABEL-A', B: 'LABEL-B' } },
  predictions: {
    source: 'model',
    models: [
      {
        name: 'trend',
        version: 1,
        metrics: { pr_auc: 0.5, roc_auc: null },
        created_at: '2026-12-01T10:00:00Z',
        is_active: true,
      },
    ],
    baselines: {
      recency: { pr_auc: null, precision_at_10: 0.2, roc_auc: 0.6, prevalence: null },
    },
  },
  sources: [
    { name: 'github', description: 'Repos and stars', last_at: '2026-12-20T00:00:00Z', mentions_14d: 1234 },
    { name: 'hn', description: '', last_at: null, mentions_14d: 5 },
  ],
  coverage: { mentions_since: '2026-01-02', stats_since: null, trends_v2_since: '2026-12-01' },
  review: { approved: 10, candidate: 3, rejected: 2, process: 'PROCESS-TEXT' },
}

describe('about utils', () => {
  it('formats metrics and never prints null or NaN', () => {
    expect(formatMetric(null)).toBe('n/a')
    expect(formatMetric(undefined)).toBe('n/a')
    expect(formatMetric(NaN)).toBe('n/a')
    expect(formatMetric(0.12345)).toBe('0.123')
    expect(formatMetric(0)).toBe('0')
  })

  it('formats dates', () => {
    expect(formatAboutDate(null)).toBe('n/a')
    expect(formatAboutDate('garbage')).toBe('n/a')
    expect(formatAboutDate('2026-01-02')).toBe('Jan 2, 2026')
  })

  it('skips null model metrics but keeps baseline columns', () => {
    expect(modelMetricRows({ pr_auc: 0.5, roc_auc: null }).map((r) => r.key)).toEqual(['pr_auc'])
    expect(baselineRows({ x: { pr_auc: null, precision_at_10: 1, roc_auc: 1, prevalence: 1 } })[0]!.cells[0]!.value).toBe('n/a')
  })
})

describe('AboutContent', () => {
  it('renders the formula and every source row from the response', () => {
    const w = mount(AboutContent, { props: { data: response } })
    const text = w.text()
    expect(text).toContain('FORMULA-FROM-API a + b')
    expect(text).toContain('HIT-TEXT')
    expect(text).toContain('LABEL-A')
    expect(text).toContain('LABEL-B')
    expect(text).toContain('PROCESS-TEXT')
    const rows = w.findAll('[data-test=source-row]')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.text()).toContain('github')
    expect(rows[0]!.text()).toContain('Repos and stars')
    expect(rows[0]!.text()).toContain('1,234')
    expect(rows[1]!.text()).toContain('hn')
    expect(rows[1]!.text()).toContain('n/a')
  })

  it('renders n/a for null metrics, never null or NaN', () => {
    const w = mount(AboutContent, { props: { data: response } })
    expect(w.text()).toContain('n/a')
    expect(w.text()).not.toMatch(/\bnull\b|NaN|undefined/)
  })
})
