import { onBeforeUnmount, onMounted, ref } from 'vue'

export interface ChartTheme {
  /** Main accent, used for single-series charts. */
  accent: string
  /** Strong text, used for legends and tooltip titles. */
  text: string
  /** Secondary text, used for ticks and tooltip bodies. */
  textMuted: string
  grid: string
  border: string
  tooltipBg: string
  /** Up to five series colors that differ by hue. */
  series: string[]
}

const FALLBACK: ChartTheme = {
  accent: '#58a6ff',
  text: '#f0f6fc',
  textMuted: '#8b949e',
  grid: 'rgba(88, 166, 255, 0.1)',
  border: 'rgba(88, 166, 255, 0.15)',
  tooltipBg: '#161b22',
  series: ['#58a6ff', '#ffa657', '#3fb950', '#d2a8ff', '#dbab09'],
}

/** CSS variables behind the series colors, in series order. Swatches elsewhere use the same ones. */
export const SERIES_VARS = [
  '--color-accent',
  '--color-orange',
  '--color-success',
  '--color-purple',
  '--color-yellow',
]

/** Reads the chart colors from the active theme's CSS variables. Missing variables use a fallback. */
export function readChartTheme(root?: Element | null): ChartTheme {
  const el =
    root ?? (typeof document !== 'undefined' ? (document.documentElement as Element) : null)
  if (!el || typeof getComputedStyle === 'undefined')
    return { ...FALLBACK, series: [...FALLBACK.series] }
  const css = getComputedStyle(el)
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback
  return {
    accent: v('--color-accent', FALLBACK.accent),
    text: v('--color-text', FALLBACK.text),
    textMuted: v('--color-text-secondary', FALLBACK.textMuted),
    grid: v('--color-border-subtle', FALLBACK.grid),
    border: v('--color-border', FALLBACK.border),
    tooltipBg: v('--color-bg-secondary', FALLBACK.tooltipBg),
    series: SERIES_VARS.map((name, i) => v(name, FALLBACK.series[i]!)),
  }
}

const DASHES: number[][] = [[], [6, 4], [2, 3], [10, 3, 2, 3], [4, 4]]
const POINTS = ['circle', 'rect', 'triangle', 'rectRot', 'star'] as const

/** Line dash and point shape for series `i`, so lines differ by more than hue. */
export const seriesStyle = (i: number) => ({
  dash: DASHES[i % DASHES.length]!,
  pointStyle: POINTS[i % POINTS.length]!,
})

/**
 * A reactive theme that updates when the `light` class on `<html>` changes.
 * Use inside a component's setup.
 */
export function useChartTheme() {
  const theme = ref<ChartTheme>(readChartTheme())
  let observer: MutationObserver | null = null

  onMounted(() => {
    theme.value = readChartTheme()
    if (typeof MutationObserver === 'undefined') return
    observer = new MutationObserver(() => {
      theme.value = readChartTheme()
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  })
  onBeforeUnmount(() => observer?.disconnect())

  return theme
}

export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Returns `color` with the given alpha. Understands `#rgb`, `#rrggbb` and `rgb()/rgba()`. */
export function withAlpha(color: string, alpha: number): string {
  const c = color.trim()
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c)
  if (hex) {
    const h = hex[1]!.length === 3 ? [...hex[1]!].map((x) => x + x).join('') : hex[1]!
    const n = parseInt(h, 16)
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
  }
  const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(c)
  if (rgb) return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, ${alpha})`
  return c
}
