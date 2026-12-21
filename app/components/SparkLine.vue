<template>
  <svg
    :width="width"
    :height="height"
    class="inline-block align-middle"
    role="img"
    :aria-label="label"
  >
    <polyline
      v-if="points.length > 1"
      :points="pointsText"
      fill="none"
      :stroke="color"
      stroke-width="1.5"
      stroke-linejoin="round"
      stroke-linecap="round"
    />
    <circle
      v-else-if="points.length === 1"
      :cx="points[0]![0]"
      :cy="points[0]![1]"
      r="2"
      :fill="color"
    />
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    values: number[]
    width?: number
    height?: number
    /** Any CSS color. Defaults to the theme accent. */
    color?: string
    /** Overrides the generated description. */
    ariaLabel?: string
  }>(),
  { width: 60, height: 20, color: 'var(--color-accent)', ariaLabel: undefined },
)

const clean = computed(() => props.values.filter((v) => Number.isFinite(v)))

const points = computed<[number, number][]>(() => {
  const v = clean.value
  if (!v.length) return []
  const max = Math.max(...v)
  const min = Math.min(...v)
  const range = max - min || 1
  const y = (n: number) =>
    v.length === 1 || max === min
      ? props.height / 2
      : props.height - ((n - min) / range) * (props.height - 4) - 2
  if (v.length === 1) return [[props.width / 2, y(v[0]!)]]
  return v.map((n, i) => [(i / (v.length - 1)) * props.width, y(n)])
})

const pointsText = computed(() => points.value.map(([x, y]) => `${x},${y}`).join(' '))

const label = computed(() => {
  if (props.ariaLabel) return props.ariaLabel
  const v = clean.value
  if (!v.length) return 'Score trend: no data'
  if (v.length === 1) return `Score trend: one value, ${v[0]}`
  return `Score trend: from ${v[0]} to ${v[v.length - 1]}, low ${Math.min(...v)}, high ${Math.max(...v)}`
})
</script>
