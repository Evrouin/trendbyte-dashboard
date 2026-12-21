import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const route = { path: '/trends/react', fullPath: '/trends/react' }
vi.stubGlobal('useRoute', () => route)
vi.stubGlobal('useStatus', () => ({ status: ref(null) }))
vi.stubGlobal('useFreshnessLabel', () => computed(() => 'Updated 3 hours ago'))
vi.stubGlobal('useTheme', () => ({ isDark: ref(true), toggle: vi.fn(), init: vi.fn() }))
Object.entries({ ref, computed, watch, onMounted, onBeforeUnmount }).forEach(([k, v]) =>
  vi.stubGlobal(k, v),
)

import Layout from '../app/layouts/default.vue'
import NavMenu from '../app/components/NavMenu.vue'

const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const make = () =>
  mount(Layout, {
    global: { stubs: { NuxtLink, StaleBanner: true, ExportModal: true }, components: { NavMenu } },
    slots: { default: '<p data-test="page">Page</p>' },
  })

describe('default layout', () => {
  it('starts with a skip link that targets the main landmark', () => {
    const w = make()
    const first = w.find('a, button')
    expect(first.attributes('data-test')).toBe('skip-link')
    expect(first.attributes('href')).toBe('#main')
    expect(w.find('main#main').exists()).toBe(true)
  })

  it('marks the current section with aria-current', () => {
    const w = make()
    const current = w.findAll('nav[aria-label=Primary] a[aria-current=page]')
    expect(current.map((a) => a.text())).toEqual(['Trends'])
  })

  it('shows the freshness label in the footer and no separate freshness row', () => {
    const w = make()
    expect(w.find('footer').text()).toContain('Updated 3 hours ago')
    expect(w.find('main').text()).not.toContain('Updated')
  })

  it('does not use the old uppercase wide-tracked wordmark', () => {
    expect(make().html()).not.toContain('tracking-widest')
  })

  it('links to the about pages from the footer', () => {
    const hrefs = make()
      .findAll('footer a')
      .map((a) => a.attributes('href'))
    expect(hrefs).toContain('/about')
    expect(hrefs).toContain('/track-record')
  })
})
