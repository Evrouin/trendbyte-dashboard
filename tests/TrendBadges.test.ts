import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed } from 'vue'

vi.stubGlobal('computed', computed)
import TrendBadges from '../app/components/TrendBadges.vue'

const labels = (lifecycle: string) =>
  mount(TrendBadges, { props: { lifecycle } })
    .findAll('span')
    .map((s) => s.text())

describe('TrendBadges lifecycle', () => {
  it('renders a Peaking badge with the warning classes', () => {
    const w = mount(TrendBadges, { props: { lifecycle: 'peaking' } })
    expect(w.text()).toBe('Peaking')
    expect(w.find('span').classes()).toEqual(
      expect.arrayContaining(['bg-warning/20', 'text-warning']),
    )
  })
  it('keeps rising and declining', () => {
    expect(labels('rising')).toEqual(['Rising'])
    expect(labels('declining')).toEqual(['Declining'])
  })
  it('renders no badge for stable', () => {
    expect(labels('stable')).toEqual([])
  })
})
