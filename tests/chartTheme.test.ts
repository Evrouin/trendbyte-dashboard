import { describe, it, expect, afterEach } from 'vitest'
import { readChartTheme, seriesStyle, withAlpha } from '../app/utils/chartTheme'
import { alignSeries } from '../app/utils/chartAlign'

const setVars = (el: HTMLElement, vars: Record<string, string>) =>
  Object.entries(vars).forEach(([k, v]) => el.style.setProperty(k, v))

afterEach(() => document.documentElement.removeAttribute('style'))

describe('chartTheme', () => {
  it('uses fallbacks when the theme variables are missing', () => {
    const t = readChartTheme(document.createElement('div'))
    expect(t.accent).toBeTruthy()
    expect(t.series).toHaveLength(5)
  })

  it('reads different values for different themes', () => {
    const dark = document.createElement('div')
    setVars(dark, { '--color-accent': '#58a6ff', '--color-text': '#f0f6fc' })
    const light = document.createElement('div')
    setVars(light, { '--color-accent': '#0969da', '--color-text': '#1f2328' })
    document.body.append(dark, light)
    const a = readChartTheme(dark)
    const b = readChartTheme(light)
    expect(a.accent).toBe('#58a6ff')
    expect(b.accent).toBe('#0969da')
    expect(a.text).not.toBe(b.text)
    expect(a.series[0]).not.toBe(b.series[0])
  })

  it('gives each series a different dash and point style', () => {
    const styles = [0, 1, 2, 3, 4].map(seriesStyle)
    expect(new Set(styles.map((s) => s.pointStyle)).size).toBe(5)
    expect(new Set(styles.map((s) => s.dash.join(','))).size).toBe(5)
  })

  it('applies alpha to hex and rgb colors', () => {
    expect(withAlpha('#58a6ff', 0.5)).toBe('rgba(88, 166, 255, 0.5)')
    expect(withAlpha('#fff', 0.1)).toBe('rgba(255, 255, 255, 0.1)')
    expect(withAlpha('rgb(1, 2, 3)', 0.2)).toBe('rgba(1, 2, 3, 0.2)')
    expect(withAlpha('var(--x)', 0.2)).toBe('var(--x)')
  })
})

describe('alignSeries', () => {
  it('aligns by date and leaves gaps as null', () => {
    const out = alignSeries([
      {
        name: 'A',
        labels: [],
        values: [1, 2, 3],
        dates: ['2026-03-01', '2026-03-02', '2026-03-03'],
      },
      { name: 'B', labels: [], values: [9, 8], dates: ['2026-03-02T10:00:00Z', '2026-03-04'] },
    ])
    expect(out.labels).toEqual(['2026-03-01', '2026-03-02', '2026-03-03', '2026-03-04'])
    expect(out.series[0]!.data).toEqual([1, 2, 3, null])
    expect(out.series[1]!.data).toEqual([null, 9, null, 8])
  })

  it('formats labels', () => {
    const out = alignSeries(
      [{ name: 'A', labels: [], values: [1], dates: ['2026-03-05'] }],
      (d) => `day ${d.slice(8)}`,
    )
    expect(out.labels).toEqual(['day 05'])
  })

  it('falls back to position when dates are missing and keeps the longest labels', () => {
    const out = alignSeries([
      { name: 'A', labels: ['a', 'b'], values: [1, 2] },
      { name: 'B', labels: ['a', 'b', 'c'], values: [5, 6, 7] },
    ])
    expect(out.labels).toEqual(['a', 'b', 'c'])
    expect(out.series[0]!.data).toEqual([1, 2, null])
  })

  it('handles no series', () => {
    expect(alignSeries([])).toEqual({ labels: [], series: [] })
  })
})

describe('alignSeries color index', () => {
  it('keeps the series list order and leaves color choice to the chart', () => {
    const out = alignSeries([
      { name: 'A', labels: [], values: [1], dates: ['2026-03-01'], colorIndex: 2 },
    ])
    expect(out.series[0]!.name).toBe('A')
  })
})
