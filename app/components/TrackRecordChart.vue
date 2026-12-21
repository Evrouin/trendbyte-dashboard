<template>
  <Bar :data="chartData" :options="chartOptions" role="img" :aria-label="ariaLabel" />
</template>

<script setup lang="ts">
import { Bar } from 'vue-chartjs'
import {
  Chart as ChartJS,
  BarController,
  BarElement,
  CategoryScale,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js'
import { chartSummary, formatRatio, weeklyChartPoints } from '~/utils/trackRecord'

ChartJS.register(
  BarController,
  BarElement,
  CategoryScale,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
)

type Week = { week: string; resolved: number; hits: number; precision: number | null }

const props = defineProps<{
  weekly: Week[]
  baseRate: number | null
  title: string
}>()

const points = computed(() => weeklyChartPoints(props.weekly))
const ariaLabel = computed(() => chartSummary(props.title, props.weekly, props.baseRate))

// Theme tokens are read from CSS variables so dark and light both stay legible.
const colors = ref({
  accent: '#58a6ff',
  text: '#8b949e',
  grid: 'rgba(88, 166, 255, 0.1)',
  bg: '#161b22',
  fg: '#f0f6fc',
})

const readColors = () => {
  const css = getComputedStyle(document.documentElement)
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback
  colors.value = {
    accent: v('--color-accent', colors.value.accent),
    text: v('--color-text-secondary', colors.value.text),
    grid: v('--color-border-subtle', colors.value.grid),
    bg: v('--color-bg-secondary', colors.value.bg),
    fg: v('--color-text', colors.value.fg),
  }
}

let observer: MutationObserver | null = null
onMounted(() => {
  readColors()
  observer = new MutationObserver(readColors)
  observer.observe(document.documentElement, { attributes: true })
})
onBeforeUnmount(() => observer?.disconnect())

const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const chartData = computed(() => {
  const pts = points.value
  const datasets: Record<string, unknown>[] = [
    {
      type: 'bar',
      label: 'Precision',
      data: pts.map((w) => Number(((w.precision as number) * 100).toFixed(1))),
      backgroundColor: colors.value.accent,
      borderRadius: 2,
      maxBarThickness: 36,
      order: 2,
    },
  ]
  if (props.baseRate !== null && Number.isFinite(props.baseRate)) {
    datasets.push({
      type: 'line',
      label: 'Base rate',
      data: pts.map(() => Number((props.baseRate! * 100).toFixed(1))),
      borderColor: colors.value.text,
      borderDash: [5, 4],
      borderWidth: 1.5,
      pointRadius: 0,
      pointHoverRadius: 0,
      fill: false,
      order: 1,
    })
  }
  return { labels: pts.map((w) => w.week), datasets } as never
})

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  animation: reduceMotion() ? (false as const) : undefined,
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: colors.value.bg,
      borderColor: colors.value.grid,
      borderWidth: 1,
      titleColor: colors.value.fg,
      bodyColor: colors.value.text,
      callbacks: {
        label: (ctx: { datasetIndex: number; dataIndex: number }) => {
          const w = points.value[ctx.dataIndex]
          if (!w) return ''
          if (ctx.datasetIndex === 1) return `Base rate ${formatRatio(props.baseRate)}`
          return `${formatRatio(w.precision)}: ${w.hits} of ${w.resolved} hit`
        },
      },
    },
  },
  scales: {
    x: {
      ticks: { color: colors.value.text, font: { size: 11 }, maxRotation: 0, autoSkip: true },
      grid: { display: false },
      border: { color: colors.value.grid },
    },
    y: {
      min: 0,
      max: 100,
      ticks: {
        color: colors.value.text,
        font: { size: 11 },
        stepSize: 25,
        callback: (v: string | number) => `${v}%`,
      },
      grid: { color: colors.value.grid, lineWidth: 1 },
      border: { display: false },
    },
  },
}))
</script>
