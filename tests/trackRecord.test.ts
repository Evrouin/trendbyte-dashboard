import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import TrackRecordView from '../app/components/TrackRecordView.vue'
import {
  formatHitCounts,
  formatLift,
  isSmallSample,
  outcomeInfo,
  SMALL_SAMPLE,
  formatRatio,
  weeklyChartSeries,
} from '../app/utils/trackRecord'
import type { TrackRecordResponse } from '../app/types'

const TrackRecordChart = {
  props: ['weekly', 'baseRate', 'title'],
  template: '<div data-test="chart" :data-base-rate="baseRate" :aria-label="title" />',
}
const TechIcon = {
  props: ['name', 'size'],
  template: '<i data-test="icon" :data-name="name" />',
}
const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const DocSection = {
  props: ['id', 'title', 'number'],
  template: '<section :id="id"><h2>{{ number }} {{ title }}</h2><slot /></section>',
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
  mount(TrackRecordView, {
    props: { data },
    global: { stubs: { TrackRecordChart, TechIcon, NuxtLink, DocSection } },
  })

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
  it('leaves weeks without a precision out of the weekly series', () => {
    expect(
      weeklyChartSeries([
        { week: '2026-12-21', precision: 0.5 },
        { week: '2026-12-28', precision: null },
      ]),
    ).toEqual({ labels: ['2026-12-21'], values: [50] })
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
    expect(rows[0]!.text()).toContain('Trended')
    expect(rows[1]!.text()).toContain('Did not trend')
  })

  it('renders the definition from the response', () => {
    const w = render({ ...base, definition: 'Custom definition text' })
    expect(w.find('[data-test=definition]').text()).toBe('Custom definition text')
  })
})

const model = (over: Partial<TrackRecordResponse['models'][number]> = {}) => ({
  model_version: 'trend:v1',
  resolved: 40,
  hits: 10,
  precision: 0.25,
  base_rate: 0.1,
  lift: 2.5,
  weekly: [{ week: '2026-12-28', resolved: 40, hits: 10, precision: 0.25 }],
  ...over,
})

const rec = (name: string, outcome: string) => ({
  name,
  model_version: 'trend:v1',
  confidence: 0.4,
  predicted_at: '2026-12-21T05:00:00Z',
  outcome: outcome as 'trended',
  hit: outcome === 'trended',
})

describe('TrackRecordView details', () => {
  it('renders one TechIcon per recent row with the right name', () => {
    const names = ['Bun', 'Deno', 'Go']
    const w = render({ ...base, models: [model()], recent: names.map((n) => rec(n, 'trended')) })
    const icons = w.findAll('[data-test=icon]')
    expect(icons.map((i) => i.attributes('data-name'))).toEqual(names)
    expect(w.findAll('[data-test=recent]')).toHaveLength(3)
    expect(w.find('a[href="/trends/bun"]').exists()).toBe(true)
  })

  it('maps outcomes to icon and label, with a fallback for unknown values', () => {
    const w = render({
      ...base,
      models: [model()],
      recent: [
        rec('A', 'trended'),
        rec('B', 'not_trended'),
        rec('C', 'pending'),
        rec('D', 'weird'),
      ],
    })
    const cells = w.findAll('[data-test=outcome]')
    const got = cells.map((c) => [c.find('svg').attributes('data-icon'), c.text()])
    expect(got).toEqual([
      ['hit', 'Trended'],
      ['miss', 'Did not trend'],
      ['pending', 'Pending'],
      ['unknown', 'weird'],
    ])
    for (const c of cells) expect(c.find('svg').attributes('aria-hidden')).toBe('true')
    expect(outcomeInfo('x')).toEqual({ kind: 'unknown', label: 'x' })
  })

  it('shows 10 rows and toggles to all', async () => {
    const recent = Array.from({ length: 13 }, (_, i) => rec(`T${i}`, 'trended'))
    const w = render({ ...base, models: [model()], recent })
    expect(w.findAll('[data-test=recent]')).toHaveLength(10)
    const btn = w.find('[data-test=toggle]')
    expect(btn.text()).toBe('Show all 13')
    expect(btn.attributes('aria-expanded')).toBe('false')
    await btn.trigger('click')
    expect(w.findAll('[data-test=recent]')).toHaveLength(13)
    expect(w.find('[data-test=toggle]').attributes('aria-expanded')).toBe('true')
  })

  it('has no toggle with 10 rows or fewer', () => {
    const recent = Array.from({ length: 10 }, (_, i) => rec(`T${i}`, 'trended'))
    expect(
      render({ ...base, models: [model()], recent })
        .find('[data-test=toggle]')
        .exists(),
    ).toBe(false)
  })

  it('shows the small-sample note only below the threshold', () => {
    expect(SMALL_SAMPLE).toBe(30)
    expect(isSmallSample(29)).toBe(true)
    expect(isSmallSample(30)).toBe(false)
    const note = 'Small sample: treat these percentages as provisional.'
    const small = render({ ...base, models: [model({ resolved: 29 })] })
    expect(small.find('[data-test=small-sample]').text()).toBe(note)
    const big = render({ ...base, models: [model({ resolved: 30 })] })
    expect(big.find('[data-test=small-sample]').exists()).toBe(false)
  })

  it('renders n/a and no reference line for a null base_rate', () => {
    const w = render({ ...base, models: [model({ base_rate: null, lift: null })] })
    expect(w.find('[data-test=summary-table]').text()).toContain('n/a')
    expect(w.find('[data-test=chart]').attributes('data-base-rate')).toBeUndefined()
    expect(w.find('figcaption').text()).not.toContain('Dashed')
    const w2 = render({ ...base, models: [model()] })
    expect(w2.find('[data-test=chart]').attributes('data-base-rate')).toBe('0.1')
  })

  it('lists null-precision weeks in the table but not in the chart series', () => {
    const weekly = [
      { week: '2026-12-14', resolved: 0, hits: 0, precision: null },
      { week: '2026-12-21', resolved: 4, hits: 1, precision: 0.25 },
    ]
    const w = render({ ...base, models: [model({ weekly })] })
    const rows = w.findAll('[data-test=week]')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.text()).toContain('n/a')
    expect(weeklyChartSeries(weekly).labels).toEqual(['2026-12-21'])
  })

  it('shows a text instead of a chart when no week has a precision', () => {
    const weekly = [{ week: '2026-12-14', resolved: 0, hits: 0, precision: null }]
    const w = render({ ...base, models: [model({ weekly })] })
    expect(w.find('[data-test=chart]').exists()).toBe(false)
    expect(w.find('[data-test=no-chart]').exists()).toBe(true)
  })

  it('renders the real sample without null, NaN or undefined text', () => {
    const w = render(SAMPLE)
    const text = w.text()
    for (const bad of ['null', 'NaN', 'undefined']) expect(text).not.toContain(bad)
    expect(text).toContain('3 of 20 resolved, 15%')
    expect(text).toContain('49 predictions are still pending')
    expect(w.find('[data-test=definition]').text()).toBe(SAMPLE.definition)
    expect(w.findAll('[data-test=icon]')).toHaveLength(10)
    expect(w.find('figcaption').text()).toContain(
      'Figure 1. Weekly precision of rule:rising_stars.',
    )
  })
})

const SAMPLE = {
  generated_at: '2026-12-21T03:32:28.446736+00:00',
  days: 90,
  models: [
    {
      model_version: 'rule:rising_stars',
      resolved: 20,
      hits: 3,
      precision: 0.15,
      base_rate: null,
      lift: null,
      weekly: [
        {
          week: '2026-11-16',
          resolved: 3,
          hits: 1,
          precision: 0.3333,
        },
        {
          week: '2026-11-23',
          resolved: 7,
          hits: 0,
          precision: 0.0,
        },
        {
          week: '2026-11-30',
          resolved: 4,
          hits: 0,
          precision: 0.0,
        },
        {
          week: '2026-12-07',
          resolved: 6,
          hits: 2,
          precision: 0.3333,
        },
      ],
    },
  ],
  recent: [
    {
      name: 'Kotlin',
      model_version: 'rule:rising_stars',
      confidence: 0.4,
      predicted_at: '2026-12-13T05:33:30.831781+00:00',
      outcome: 'not_trended',
      hit: false,
    },
    {
      name: 'Haskell',
      model_version: 'rule:rising_stars',
      confidence: 0.4,
      predicted_at: '2026-12-13T05:33:30.831781+00:00',
      outcome: 'not_trended',
      hit: false,
    },
    {
      name: 'Phaser',
      model_version: 'rule:rising_stars',
      confidence: 0.4,
      predicted_at: '2026-12-09T00:36:12.865034+00:00',
      outcome: 'not_trended',
      hit: false,
    },
    {
      name: 'Windows',
      model_version: 'rule:rising_stars',
      confidence: 0.4,
      predicted_at: '2026-12-08T03:27:04.933558+00:00',
      outcome: 'trended',
      hit: true,
    },
    {
      name: 'Assembly',
      model_version: 'rule:rising_stars',
      confidence: 0.4,
      predicted_at: '2026-12-08T03:27:04.933558+00:00',
      outcome: 'not_trended',
      hit: false,
    },
    {
      name: 'Claude',
      model_version: 'rule:rising_stars',
      confidence: 0.4,
      predicted_at: '2026-12-08T03:27:04.933558+00:00',
      outcome: 'trended',
      hit: true,
    },
    {
      name: 'Cloudflare',
      model_version: 'rule:rising_stars',
      confidence: 0.4,
      predicted_at: '2026-12-03T16:24:37.383871+00:00',
      outcome: 'not_trended',
      hit: false,
    },
    {
      name: 'Nix',
      model_version: 'rule:rising_stars',
      confidence: 0.4,
      predicted_at: '2026-12-03T16:24:37.383871+00:00',
      outcome: 'not_trended',
      hit: false,
    },
    {
      name: 'PyTorch',
      model_version: 'rule:rising_stars',
      confidence: 0.4,
      predicted_at: '2026-12-03T16:24:37.383871+00:00',
      outcome: 'not_trended',
      hit: false,
    },
    {
      name: 'Anthropic',
      model_version: 'rule:rising_stars',
      confidence: 0.6,
      predicted_at: '2026-12-01T04:34:20.075096+00:00',
      outcome: 'not_trended',
      hit: false,
    },
    {
      name: 'Git',
      model_version: 'rule:rising_stars',
      confidence: 0.4,
      predicted_at: '2026-11-28T21:38:41.506255+00:00',
      outcome: 'not_trended',
      hit: false,
    },
    {
      name: 'Ruby',
      model_version: 'rule:rising_stars',
      confidence: 0.4,
      predicted_at: '2026-11-27T22:35:16.211148+00:00',
      outcome: 'not_trended',
      hit: false,
    },
  ],
  pending: 49,
  legacy_excluded: 0,
  definition:
    'A prediction made on day t is a hit when the technology enters the top 10 of the emergence trends on at least one of the 7 days after t (t+1 to t+7) and was not in that top 10 on any of the 7 days up to and including t. Technologies are matched to trends through approved names. A prediction is resolved once those 7 days have passed and at least 4 days in each window have trend data; until then it is pending. Only approved technology names are counted, and only outcomes judged by this definition (older outcomes judged by a mentions-doubling rule are excluded, see legacy_excluded).',
} as unknown as TrackRecordResponse
