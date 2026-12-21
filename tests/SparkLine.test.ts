import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed } from 'vue'
vi.stubGlobal('computed', computed)
import SparkLine from '../app/components/SparkLine.vue'

const html = (values: number[]) => mount(SparkLine, { props: { values } }).html()

describe('SparkLine', () => {
  it('never renders NaN for empty, single or flat series', () => {
    for (const v of [[], [5], [3, 3, 3], [1, 2, 3]]) {
      const h = html(v)
      expect(h).not.toContain('NaN')
      expect(h).not.toContain('Infinity')
    }
  })

  it('draws a dot for one value and a line for several', () => {
    expect(
      mount(SparkLine, { props: { values: [5] } })
        .find('circle')
        .exists(),
    ).toBe(true)
    expect(
      mount(SparkLine, { props: { values: [1, 2] } })
        .find('polyline')
        .exists(),
    ).toBe(true)
    expect(
      mount(SparkLine, { props: { values: [] } })
        .find('polyline')
        .exists(),
    ).toBe(false)
  })

  it('describes the data in its label', () => {
    const w = mount(SparkLine, { props: { values: [10, 20, 15] } })
    expect(w.attributes('aria-label')).toBe('Score trend: from 10 to 15, low 10, high 20')
    expect(mount(SparkLine, { props: { values: [] } }).attributes('aria-label')).toContain(
      'no data',
    )
    expect(
      mount(SparkLine, { props: { values: [1, 2], ariaLabel: 'Up 1 point' } }).attributes(
        'aria-label',
      ),
    ).toBe('Up 1 point')
  })

  it('ignores non-finite values and uses the theme color by default', () => {
    const w = mount(SparkLine, { props: { values: [1, Number.NaN, 3] } })
    expect(w.html()).not.toContain('NaN')
    expect(w.find('polyline').attributes('stroke')).toBe('var(--color-accent)')
  })
})
