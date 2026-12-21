import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import NewsList from '../app/components/NewsList.vue'

const NuxtLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const NOW = Date.parse('2026-03-10T15:00:00Z')
const item = (over: Record<string, unknown> = {}) =>
  ({
    source: 'hackernews',
    name: 'React',
    url: 'https://www.example.com/a',
    description: 'A post about React',
    stars: 1500,
    collected_at: '2026-03-10T09:05:00Z',
    ...over,
  }) as never
const make = (items: unknown[]) =>
  mount(NewsList, {
    props: { items: items as never, now: NOW },
    global: { stubs: { NuxtLink, TechIcon: true } },
  })

describe('NewsList', () => {
  it('groups by day with day headings and one header row', () => {
    const w = make([
      item(),
      item({ collected_at: '2026-03-09T20:00:00Z', description: 'Yesterday post' }),
    ])
    expect(w.findAll('[data-test=day-heading]').map((h) => h.text())).toEqual([
      'Today',
      'Yesterday',
    ])
    expect(w.findAll('thead')).toHaveLength(1)
    expect(w.findAll('[data-test=item]')).toHaveLength(2)
  })

  it('shows time in UTC, the headline as a link and the technology with its icon', () => {
    const w = make([item()])
    const row = w.find('[data-test=item]')
    expect(row.text()).toContain('09:05')
    const link = row.find('a[target=_blank]')
    expect(link.text()).toContain('A post about React')
    expect(link.attributes('rel')).toBe('noopener noreferrer')
    expect(link.find('.sr-only').text()).toBe('(opens in a new tab)')
    expect(
      row.findComponent({ name: 'TechIcon' }).exists() || row.html().includes('tech-icon'),
    ).toBe(true)
    expect(row.find('a[href="/trends/react"]').exists()).toBe(true)
  })

  it('shows the site, never the raw URL, when a post has no description', () => {
    const w = make([item({ description: '' })])
    expect(w.find('[data-test=item] a').text()).toContain('example.com')
    expect(w.text()).not.toContain('https://')
  })

  it('explains points from the sources that are present', () => {
    const w = make([item(), item({ source: 'github' })])
    expect(w.find('caption').text()).toBe('Points are points on Hacker News and stars on GitHub.')
    expect(
      make([item({ source: 'reddit' })])
        .find('caption')
        .text(),
    ).not.toContain('GitHub')
  })

  it('has a second line for small screens and no raw nulls', () => {
    const w = make([item({ name: '', stars: 0 })])
    expect(w.text()).toContain('n/a')
    expect(w.text()).not.toMatch(/null|undefined|NaN/)
  })

  it('ties each day heading to its rows with a rowgroup scope', () => {
    const w = make([item()])
    expect(w.find('[data-test=day-heading]').attributes('scope')).toBe('rowgroup')
  })

  it('has no glass cards', () => {
    expect(make([item()]).html()).not.toContain('glass-card')
  })
})
