import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PageHeader from '../app/components/PageHeader.vue'
import Stat from '../app/components/Stat.vue'
import StatStrip from '../app/components/StatStrip.vue'
import Delta from '../app/components/Delta.vue'
import EmptyState from '../app/components/EmptyState.vue'
import DocSection from '../app/components/DocSection.vue'
import { formatDeltaText, deltaDirection } from '../app/utils/deltaText'

describe('PageHeader', () => {
  it('renders title, lead and slots', () => {
    const w = mount(PageHeader, {
      props: { title: 'Trends', lead: 'Ranked by score.' },
      slots: { meta: 'Updated 3 hours ago', actions: '<button>Export</button>' },
    })
    expect(w.find('h1').text()).toBe('Trends')
    expect(w.text()).toContain('Ranked by score.')
    expect(w.find('[data-test=meta]').text()).toBe('Updated 3 hours ago')
    expect(w.find('button').text()).toBe('Export')
  })

  it('omits empty regions', () => {
    const w = mount(PageHeader, { props: { title: 'News' } })
    expect(w.find('[data-test=meta]').exists()).toBe(false)
    expect(w.find('p').exists()).toBe(false)
  })
})

describe('Stat and StatStrip', () => {
  it('always shows the label and shows n/a for empty values', () => {
    const w = mount(Stat, { props: { label: 'Mentions', value: null } })
    expect(w.find('dt').text()).toBe('Mentions')
    expect(w.find('dd').text()).toBe('n/a')
  })

  it('does not print n/a next to a delta when the value is carried by the delta', () => {
    const w = mount(Stat, {
      props: { label: 'Growth', value: null },
      slots: { delta: '<span data-test="d">+5%</span>' },
    })
    expect(w.find('dd').text()).toBe('+5%')
  })

  it('renders value, unit, caption and the delta slot', () => {
    const w = mount(Stat, {
      props: { label: 'Score', value: 73, unit: '/ 100', caption: 'Emergence score' },
      slots: { delta: '<span data-test="d">+2</span>' },
    })
    expect(w.text()).toContain('73')
    expect(w.text()).toContain('/ 100')
    expect(w.text()).toContain('Emergence score')
    expect(w.find('[data-test=d]').exists()).toBe(true)
  })

  it('wraps stats in a description list', () => {
    const w = mount(StatStrip, {
      slots: { default: '<div data-test="stat"><dt>a</dt><dd>1</dd></div>' },
    })
    expect(w.element.tagName).toBe('DL')
  })
})

describe('Delta', () => {
  it('colors by direction and adds screen reader text', () => {
    const up = mount(Delta, { props: { value: 12.34 } })
    expect(up.classes()).toContain('text-success')
    expect(up.text()).toContain('+12.3%')
    expect(up.find('.sr-only').text()).toBe('up 12.3 percent')

    const down = mount(Delta, { props: { value: -4.1 } })
    expect(down.classes()).toContain('text-red')
    expect(down.text()).toContain('-4.1%')
    expect(down.find('.sr-only').text()).toBe('down 4.1 percent')
  })

  it('handles zero, null and the clamp', () => {
    expect(
      mount(Delta, { props: { value: 0 } })
        .find('.sr-only')
        .text(),
    ).toBe('no change')
    expect(mount(Delta, { props: { value: null } }).text()).toBe('n/a')
    const clamped = mount(Delta, { props: { value: 1500 } })
    expect(clamped.text()).toContain('999%+')
    expect(clamped.text()).not.toContain('+999%+')
    expect(clamped.find('.sr-only').text()).toBe('up 999 percent or more')
  })

  it('speaks custom suffixes once', () => {
    const w = mount(Delta, { props: { value: 3.5, suffix: 'pts' } })
    expect(w.find('.sr-only').text()).toBe('up 3.5 pts')
  })

  it('does not show a negative zero', () => {
    expect(formatDeltaText(-0.04)).toBe('0%')
    expect(
      mount(Delta, { props: { value: -0.04 } })
        .find('.sr-only')
        .text(),
    ).toBe('no change')
  })

  it('formats text and direction helpers', () => {
    expect(formatDeltaText(999)).toBe('999%+')
    expect(formatDeltaText(-999)).toBe('-999%+')
    expect(formatDeltaText(0.04)).toBe('0%')
    expect(deltaDirection(0.04)).toBe('flat')
    expect(deltaDirection(undefined)).toBe('none')
  })
})

describe('EmptyState', () => {
  it('renders title, description, role and actions without a card', () => {
    const w = mount(EmptyState, {
      props: { title: 'No results', description: 'Try another search.', role: 'status' },
      slots: { actions: '<a href="/x">Clear</a>' },
    })
    expect(w.attributes('role')).toBe('status')
    expect(w.text()).toContain('Try another search.')
    expect(w.find('a').exists()).toBe(true)
    expect(w.classes().join(' ')).not.toContain('glass-card')
  })
})

describe('DocSection', () => {
  it('keeps number and lead optional and renders h2 by default', () => {
    const w = mount(DocSection, { props: { id: 'a', title: 'Score' }, slots: { default: 'Body' } })
    expect(w.find('h2').text()).toBe('Score')
    expect(w.attributes('id')).toBe('a')
    expect(w.text()).toContain('Body')
  })

  it('supports h3 level, numbering and an actions slot', () => {
    const w = mount(DocSection, {
      props: { id: 'b', title: 'Sub', number: '2', level: 'h3', lead: 'Intro' },
      slots: { actions: '<a href="/all">See all</a>' },
    })
    expect(w.find('h3').exists()).toBe(true)
    expect(w.find('h2').exists()).toBe(false)
    expect(w.text()).toContain('2')
    expect(w.text()).toContain('Intro')
    expect(w.find('a').text()).toBe('See all')
  })
})
