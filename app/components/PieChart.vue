<template>
  <Doughnut :data="chartData" :options="chartOptions" role="img" :aria-label="ariaLabel" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Doughnut } from 'vue-chartjs'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'
import { prefersReducedMotion, useChartTheme } from '../utils/chartTheme'

ChartJS.register(ArcElement, Tooltip, Legend)

const props = defineProps<{
  labels: string[]
  values: number[]
}>()

const theme = useChartTheme()

const ariaLabel = computed(
  () =>
    'Breakdown: ' +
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
      // Slices past the fifth reuse the palette, so the legend stays the source of truth.
      backgroundColor: props.labels.map(
        (_, i) => theme.value.series[i % theme.value.series.length],
      ),
      borderColor: theme.value.tooltipBg,
      borderWidth: 2,
    },
  ],
}))

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  animation: prefersReducedMotion() ? (false as const) : undefined,
  plugins: {
    legend: {
      position: 'right' as const,
      labels: { color: theme.value.textMuted, boxWidth: 12, padding: 12 },
    },
    tooltip: {
      backgroundColor: theme.value.tooltipBg,
      borderColor: theme.value.border,
      borderWidth: 1,
      titleColor: theme.value.text,
      bodyColor: theme.value.textMuted,
    },
  },
}))
</script>
