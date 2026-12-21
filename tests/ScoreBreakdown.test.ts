import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed } from 'vue'

vi.stubGlobal('computed', computed)

import ScoreBreakdown from '../app/components/ScoreBreakdown.vue'

const make = (breakdown: unknown) =>
  mount(ScoreBreakdown, {
    props: { breakdown: breakdown as any },
    global: { stubs: { NuxtLink: { template: '<a :href="to"><slot /></a>', props: ['to'] } } },
  })

describe('ScoreBreakdown', () => {
  it('renders the present keys', () => {
    const w = make({
      recent_mentions: 17,
      previous_mentions: 2,
      expected_weekly: 0.456,
      lift: 3.14159,
      diversity: 0.5,
      quality: 0.8,
      active_days: 5,
      sources: ['hn', 'reddit'],
      raw: 12,
    })
    expect(w.text()).toContain('How is this score calculated?')
    for (const k of [
      'recent_mentions',
      'previous_mentions',
      'expected_weekly',
      'lift',
      'diversity',
      'quality',
      'active_days',
      'sources',
    ]) {
      expect(w.find(`[data-key=${k}]`).exists()).toBe(true)
    }
    expect(w.find('[data-key=lift]').text()).toBe('3.14')
    expect(w.find('[data-key=sources]').text()).toBe('hn, reddit')
    expect(w.find('[data-key=raw]').exists()).toBe(false)
    expect(w.find('a').attributes('href')).toBe('/about')
    expect(w.text()).not.toContain('undefined')
  })

  it('shows only the keys that are present', () => {
    const w = make({ recent_mentions: 4, lift: 0 })
    expect(w.findAll('dd')).toHaveLength(2)
    expect(w.find('[data-key=lift]').text()).toBe('0')
  })

  it('renders nothing for null, undefined and {}', () => {
    for (const b of [null, undefined, {}]) {
      const w = make(b)
      expect(w.find('details').exists()).toBe(false)
      expect(w.text()).toBe('')
    }
  })
})
