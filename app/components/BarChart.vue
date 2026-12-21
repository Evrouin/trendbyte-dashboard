<template>
  <Bar :data="chartData" :options="chartOptions" role="img" :aria-label="ariaLabel" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Bar } from 'vue-chartjs'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip } from 'chart.js'
import { prefersReducedMotion, useChartTheme, withAlpha } from '../utils/chartTheme'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip)

const props = defineProps<{
  labels: string[]
  values: number[]
  /** Used for the accessible name. The visible caption belongs to the page. */
  title?: string
}>()

const theme = useChartTheme()

const ariaLabel = computed(
  () =>
    `${props.title ?? 'Bar chart'}: ` +
    props.labels
      .slice(0, 10)
      .map((l, i) => `${l} ${props.values[i]}`)
      .join(', '),
)

const chartData = computed(() => ({
  labels: props.labels,
  datasets: [
    {
      data: props.values,
      backgroundColor: withAlpha(theme.value.accent, 0.6),
      borderColor: theme.value.accent,
      borderWidth: 1,
      borderRadius: 6,
    },
  ],
}))

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  animation: prefersReducedMotion() ? (false as const) : undefined,
  plugins: {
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
      ticks: { color: theme.value.textMuted, font: { size: 10 }, maxRotation: 45, padding: 4 },
      grid: { display: false },
      border: { color: theme.value.grid },
    },
    y: {
      ticks: { color: theme.value.textMuted, font: { size: 11 } },
      grid: { color: theme.value.grid },
      border: { display: false },
    },
  },
}))
</script>
