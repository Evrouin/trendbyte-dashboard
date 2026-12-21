<template>
  <details v-if="rows.length" class="glass-card mb-8 p-4 text-sm">
    <summary class="text-text-secondary hover:text-accent cursor-pointer font-medium transition">
      How is this score calculated?
    </summary>
    <dl class="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
      <div
        v-for="row in rows"
        :key="row.key"
        class="border-border-subtle flex items-baseline justify-between gap-3 border-b pb-1"
      >
        <dt class="text-text-secondary">{{ row.label }}</dt>
        <dd class="text-text font-semibold" :data-key="row.key">{{ row.value }}</dd>
      </div>
    </dl>
    <NuxtLink to="/about" class="text-accent mt-3 inline-block text-xs hover:underline">
      See how the score is built on the About page
    </NuxtLink>
  </details>
</template>

<script setup lang="ts">
import type { TrendBreakdown } from '~/types'

const props = defineProps<{ breakdown: TrendBreakdown | null | undefined }>()

const ROWS: { key: keyof TrendBreakdown; label: string }[] = [
  { key: 'recent_mentions', label: 'Mentions this week' },
  { key: 'previous_mentions', label: 'Mentions previous week' },
  { key: 'expected_weekly', label: 'Expected mentions per week' },
  { key: 'lift', label: 'Lift' },
  { key: 'diversity', label: 'Source diversity' },
  { key: 'quality', label: 'Quality' },
  { key: 'active_days', label: 'Active days' },
  { key: 'sources', label: 'Sources' },
]

const format = (value: unknown): string | null => {
  if (Array.isArray(value)) return value.length ? value.join(', ') : null
  if (typeof value === 'number' && Number.isFinite(value)) return String(Number(value.toFixed(2)))
  return null
}

const rows = computed(() => {
  const b = props.breakdown
  if (!b) return []
  return ROWS.flatMap(({ key, label }) => {
    const value = format(b[key])
    return value === null ? [] : [{ key, label, value }]
  })
})
</script>
