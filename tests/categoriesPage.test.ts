import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed, ref } from 'vue'

const categories = ref<unknown[]>([])
vi.stubGlobal('useHead', vi.fn())
vi.stubGlobal('useFreshnessLabel', () => computed(() => ''))
vi.stubGlobal('useApiRequest', () => ({
  data: computed(() => ({ categories: categories.value })),
  error: ref(null),
  loading: ref(false),
  refreshing: ref(false),
  retry: vi.fn(),
}))
vi.stubGlobal('computed', computed)

import Page from '../app/pages/categories/index.vue'
import PageHeader from '../app/components/PageHeader.vue'
import DocSection from '../app/components/DocSection.vue'
import DataTable from '../app/components/DataTable.vue'
import PageToc from '../app/components/PageToc.vue'

const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const LoadingRegion = {
  props: ['loading', 'refreshing', 'error', 'empty', 'emptyMessage'],
  template: '<div><slot /></div>',
}
const make = () =>
  mount(Page, {
    global: {
      stubs: { NuxtLink, TechIcon: true, SkeletonTable: true, LoadingRegion },
      components: { PageHeader, DocSection, DataTable, PageToc },
    },
  })

describe('categories page', () => {
  it('has an h1, h2 section headings and no per-category charts or cards', () => {
    categories.value = [
      { category: 'ai', trends: [{ name: 'Claude', score: 90 }] },
      {
        category: 'web',
        trends: [
          { name: 'React', score: 50 },
          { name: 'Vue', score: 70 },
        ],
      },
      { category: 'gaming', trends: [] },
    ]
    const w = make()
    expect(w.findAll('h1')).toHaveLength(1)
    expect(w.findAll('h2').map((h) => h.text())).toEqual(['Overview', 'AI', 'Web'])
    expect(w.findAll('h3')).toHaveLength(0)
    const html = w.html()
    expect(html).not.toContain('glass-card')
    expect(html).not.toContain('canvas')
    expect(html).not.toMatch(/bg-purple|bg-pink|bg-teal/)
  })

  it('sorts the summary by top score and lists empty categories on one line', () => {
    const w = make()
    const first = w
      .findAll('table')[0]!
      .findAll('tbody tr')
      .map((r) => r.find('a').text())
    expect(first).toEqual(['AI', 'Web'])
    expect(w.find('[data-test=empty-categories]').text()).toBe('No data this week: Gaming.')
  })

  it('omits the mentions column when the API does not send mentions', () => {
    const w = make()
    expect(w.findAll('table')[1]!.text()).not.toContain('Mentions')
  })

  it('links the table of contents to every section', () => {
    const w = make()
    expect(w.findAll('[data-test=toc-link]').map((a) => a.attributes('href'))).toEqual([
      '#overview',
      '#cat-ai',
      '#cat-web',
    ])
  })
})
