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
  Legend,
} from 'chart.js'
import { alignSeries, type ChartSeriesInput } from '../utils/chartAlign'
import { prefersReducedMotion, seriesStyle, useChartTheme } from '../utils/chartTheme'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend)

const props = defineProps<{
  datasets: ChartSeriesInput[]
  /** Y axis title, for example `Emergence score (0-100)`. */
  yTitle?: string
  /** Formats an ISO date for the x axis. Only used when series carry dates. */
  formatLabel?: (iso: string) => string
}>()

const theme = useChartTheme()

const aligned = computed(() => alignSeries(props.datasets, props.formatLabel))

const ariaLabel = computed(() => {
  const a = aligned.value
  if (!a.series.length) return 'Comparison chart: no data'
  const range = a.labels.length ? `, ${a.labels[0]} to ${a.labels[a.labels.length - 1]}` : ''
  return `${props.yTitle ?? 'Score'} comparison of ${a.series.map((s) => s.name).join(', ')}${range}`
})

const chartData = computed(() => ({
  labels: aligned.value.labels,
  datasets: aligned.value.series.map((s, i) => {
    // A series keeps the color it has in the selection, even when others have no data to plot.
    const idx = props.datasets.find((d) => d.name === s.name)?.colorIndex ?? i
    const color = theme.value.series[idx % theme.value.series.length]
    const style = seriesStyle(idx)
    return {
      label: s.name,
      data: s.data,
      borderColor: color,
      backgroundColor: color,
      borderDash: style.dash,
      pointStyle: style.pointStyle,
      borderWidth: 2,
      pointRadius: 3,
      tension: 0.3,
      spanGaps: true,
    }
  }),
}))

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  animation: prefersReducedMotion() ? (false as const) : undefined,
  interaction: { mode: 'index' as const, intersect: false },
  plugins: {
    // The chips and the table beside the chart act as the legend, with the same line styles.
    legend: { display: false },
    tooltip: {
      backgroundColor: theme.value.tooltipBg,
      borderColor: theme.value.border,
      borderWidth: 1,
      titleColor: theme.value.text,
      bodyColor: theme.value.textMuted,
    },
  },
  scales: {
    x: {
      ticks: { color: theme.value.textMuted, font: { size: 11 }, autoSkip: true, maxTicksLimit: 8 },
      grid: { display: false },
      border: { color: theme.value.grid },
    },
    y: {
      title: {
        display: !!props.yTitle,
        text: props.yTitle,
        color: theme.value.textMuted,
        font: { size: 11 },
      },
      ticks: { color: theme.value.textMuted, font: { size: 11 } },
      grid: { color: theme.value.grid },
      border: { display: false },
    },
  },
}))
</script>
