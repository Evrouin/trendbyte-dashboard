import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed, ref } from 'vue'

const toast = { show: vi.fn(), error: vi.fn() }
vi.stubGlobal('useToast', () => toast)
vi.stubGlobal('computed', computed)
vi.stubGlobal('ref', ref)

import TrendHeader from '../app/components/TrendHeader.vue'
import PostsTable from '../app/components/PostsTable.vue'
import RelatedTable from '../app/components/RelatedTable.vue'
import SourcesTable from '../app/components/SourcesTable.vue'
import PageToc from '../app/components/PageToc.vue'
import DataTable from '../app/components/DataTable.vue'
import Stat from '../app/components/Stat.vue'
import StatStrip from '../app/components/StatStrip.vue'
import Delta from '../app/components/Delta.vue'
import { trendSeoDescription } from '../app/utils/trendSeo'

const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const detail = (over: Record<string, unknown> = {}) =>
  ({
    trend: {
      name: 'Rust',
      score: 73.4,
      growth_pct: 12.34,
      mentions: 50,
      sources: ['hackernews', 'reddit'],
      calculated_at: '2026-03-05T10:00:00Z',
      score_version: 2,
    },
    explanation: '17 mentions this week.',
    breakdown: { recent_mentions: 17, previous_mentions: 4, sources: ['hackernews'] },
    history: [],
    posts: [],
    related: [],
    lifecycle: { phase: 'stable' },
    ...over,
  }) as never

const header = (d = detail(), rank: number | null = 4, rankOf: number | null = 30) =>
  mount(TrendHeader, {
    props: { detail: d, rank, rankOf },
    global: {
      stubs: { NuxtLink, TechIcon: true, WatchlistToggle: true },
      components: { Stat, StatStrip, Delta },
    },
  })

describe('TrendHeader', () => {
  it('leads with the score out of 100, growth, mentions and the phase', () => {
    const text = header().find('[data-test=stat-strip]').text()
    expect(text).toContain('73')
    expect(text).toContain('/ 100')
    expect(text).toContain('+12.3%')
    expect(text).toContain('17')
    expect(text).toContain('4 in the week before')
  })

  it('shows stable as text and labels the rank honestly', () => {
    const text = header().text()
    expect(text).toContain('Stable')
    expect(text).toContain('Rank 4 of 30')
    expect(text).toContain('top technologies on the Trends page')
    expect(header(detail(), null, null).text()).not.toContain('Rank')
  })

  it('falls back when the breakdown and phase are missing', () => {
    const w = header(detail({ breakdown: null, lifecycle: {} }))
    expect(w.text()).toContain('50')
    expect(w.text()).not.toMatch(/the week before|undefined|null|NaN/)
    expect(w.find('[data-test=explanation]').exists()).toBe(true)
    expect(
      header(detail({ explanation: null }))
        .find('[data-test=explanation]')
        .exists(),
    ).toBe(false)
  })

  it('states when it was updated and which score version', () => {
    expect(header().find('[data-test=updated]').text()).toBe(
      'Updated Mar 5, 2026 UTC, score version 2',
    )
  })

  it('has a labelled share button that announces the result', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    })
    const w = header()
    expect(w.find('[data-test=share]').attributes('aria-label')).toBe('Copy link to this page')
    await w.find('[data-test=share]').trigger('click')
    await new Promise((r) => setTimeout(r))
    expect(w.find('[data-test=share-status]').text()).toBe('Link copied')
  })
})

describe('trend detail tables', () => {
  const posts = Array.from({ length: 7 }, (_, i) => ({
    source: i % 2 ? 'github' : 'hackernews',
    url: `https://x.test/${i}`,
    description: `Post ${i}`,
    stars: i * 100,
    collected_at: '2026-03-01T00:00:00Z',
  }))

  it('shows five posts first, then all, with points labelled by source', async () => {
    const w = mount(PostsTable, {
      props: { posts: posts as never },
      global: { components: { DataTable } },
    })
    expect(w.findAll('[data-test=row]')).toHaveLength(5)
    expect(w.text()).toContain('100 stars')
    expect(w.text()).toContain('200 points')
    await w.find('[data-test=toggle]').trigger('click')
    expect(w.findAll('[data-test=row]')).toHaveLength(7)
    expect(w.find('[data-test=toggle]').attributes('aria-expanded')).toBe('true')
  })

  it('handles no posts and no related', () => {
    const p = mount(PostsTable, { props: { posts: [] }, global: { components: { DataTable } } })
    expect(p.text()).toContain('No posts collected yet.')
    const r = mount(RelatedTable, { props: { related: [] }, global: { components: { DataTable } } })
    expect(r.text()).toContain('No related technologies yet.')
  })

  it('does not label related values as emergence scores', () => {
    const w = mount(RelatedTable, {
      props: {
        related: [
          { name: 'Go', score: 0.2 },
          { name: 'Zig', score: -0.9 },
        ] as never,
      },
      global: { components: { DataTable }, stubs: { NuxtLink, TechIcon: true } },
    })
    expect(w.find('caption').text()).toContain('correlation')
    expect(w.findAll('tbody tr').map((r) => r.find('a').text())).toEqual(['Go', 'Zig'])
  })

  it('counts top posts per source and says what the counts are', () => {
    const w = mount(SourcesTable, {
      props: { sources: ['hackernews', 'reddit'], posts: posts as never },
      global: { components: { DataTable } },
    })
    expect(w.find('caption').text()).toContain('not all mentions')
    const rows = w.findAll('tbody tr').map((r) => r.text())
    expect(rows.some((t) => t.includes('reddit') && t.includes('0'))).toBe(true)
    expect(rows.some((t) => t.includes('github'))).toBe(true)
  })
})

describe('PageToc and SEO text', () => {
  it('lists anchors to each section', () => {
    const w = mount(PageToc, {
      props: {
        items: [
          { id: 'score', title: 'Score' },
          { id: 'history', title: 'History' },
        ],
      },
    })
    expect(w.findAll('[data-test=toc-link]').map((a) => a.attributes('href'))).toEqual([
      '#score',
      '#history',
    ])
    expect(w.find('nav').attributes('aria-label')).toBe('On this page')
  })

  it('writes a description with score, growth and phase', () => {
    expect(trendSeoDescription(detail({ lifecycle: { phase: 'rising' } }))).toBe(
      'Rust: emergence score 73/100, +12.3% week over week, phase rising.',
    )
    expect(trendSeoDescription(detail({ lifecycle: {} }))).toBe(
      'Rust: emergence score 73/100, +12.3% week over week.',
    )
  })
})
