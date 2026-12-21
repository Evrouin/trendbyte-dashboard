<template>
  <Line :data="chartData" :options="chartOptions" role="img" :aria-label="ariaLabel" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
} from 'chart.js'
import { prefersReducedMotion, useChartTheme, withAlpha } from '../utils/chartTheme'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler)

const props = defineProps<{
  labels: string[]
  values: number[]
  /** Used for the accessible name. The visible caption belongs to the page. */
  title?: string
  yMin?: number
  yMax?: number
  /** Appended to tooltip values, for example `/ 100`. */
  unit?: string
}>()

const theme = useChartTheme()

const ariaLabel = computed(() => {
  const n = props.values.length
  const head = props.title ?? 'Line chart'
  if (!n) return `${head}: no data`
  const min = Math.min(...props.values)
  const max = Math.max(...props.values)
  return `${head}: ${n} points from ${props.labels[0]} to ${props.labels[n - 1]}, from ${props.values[0]} to ${props.values[n - 1]}, low ${min}, high ${max}`
})

const chartData = computed(() => ({
  labels: props.labels,
  datasets: [
    {
      data: props.values,
      borderColor: theme.value.accent,
      backgroundColor: withAlpha(theme.value.accent, 0.1),
      borderWidth: 2,
      pointBackgroundColor: theme.value.accent,
      pointRadius: 3,
      tension: 0.3,
      fill: true,
    },
  ],
}))

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  animation: prefersReducedMotion() ? (false as const) : undefined,
  layout: { padding: { bottom: 20 } },
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: theme.value.tooltipBg,
      borderColor: theme.value.border,
      borderWidth: 1,
      titleColor: theme.value.text,
      bodyColor: theme.value.textMuted,
      callbacks: {
        label: (ctx: { parsed: { y: number | null } }) =>
          `${ctx.parsed.y}${props.unit ? ` ${props.unit}` : ''}`,
      },
    },
  },
  scales: {
    x: {
      ticks: {
        color: theme.value.textMuted,
        font: { size: 10 },
        maxRotation: 30,
        padding: 6,
        autoSkip: true,
        maxTicksLimit: 8,
      },
      grid: { display: false },
      border: { color: theme.value.grid },
    },
    y: {
      min: props.yMin,
      max: props.yMax,
      ticks: { color: theme.value.textMuted, font: { size: 11 } },
      grid: { color: theme.value.grid },
      border: { display: false },
    },
  },
}))
</script>
