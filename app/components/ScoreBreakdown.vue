<template>
  <div v-if="rows.length" data-test="breakdown">
    <DataTable
      :columns="columns"
      :rows="rows"
      row-key="key"
      dense
      caption="How the score for this technology was reached this week."
      aria-label="Score breakdown"
    />
    <p class="mt-3 text-sm">
      <NuxtLink to="/about#score" class="text-accent hover:underline">
        How the score is built
      </NuxtLink>
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { TrendBreakdown } from '../types'
import DataTable, { type DataTableColumn } from './DataTable.vue'

const props = defineProps<{ breakdown: TrendBreakdown | null | undefined }>()

// The meaning column says what each figure measures. The formula itself lives on the About page.
const ROWS: { key: keyof TrendBreakdown; label: string; meaning: string }[] = [
  { key: 'recent_mentions', label: 'Mentions, recent', meaning: 'Mentions in the recent window.' },
  {
    key: 'previous_mentions',
    label: 'Mentions, previous',
    meaning: 'Mentions in the window before it.',
  },
  {
    key: 'expected_weekly',
    label: 'Expected per week',
    meaning: 'Mentions per week expected from its own history.',
  },
  { key: 'lift', label: 'Lift', meaning: 'How far recent mentions run above that expectation.' },
  {
    key: 'diversity',
    label: 'Source diversity',
    meaning: 'How many different sources mention it.',
  },
  { key: 'quality', label: 'Quality', meaning: 'How strong the sources that mention it are.' },
  {
    key: 'active_days',
    label: 'Active days',
    meaning: 'Days in the recent window with at least one mention.',
  },
  { key: 'sources', label: 'Sources', meaning: 'Where the mentions come from.' },
]

const columns: DataTableColumn[] = [
  { key: 'label', label: 'Component' },
  { key: 'value', label: 'Value', numeric: true },
  { key: 'meaning', label: 'Meaning', hideBelow: 'sm' },
]

const format = (value: unknown): string | null => {
  if (Array.isArray(value)) return value.length ? value.join(', ') : null
  if (typeof value === 'number' && Number.isFinite(value)) return String(Number(value.toFixed(2)))
  return null
}

/** Only keys the API returned are shown. A missing key is skipped, never printed as empty. */
const rows = computed(() => {
  const b = props.breakdown
  if (!b) return []
  return ROWS.flatMap(({ key, label, meaning }) => {
    const value = format(b[key])
    return value === null ? [] : [{ key, label, value, meaning }]
  })
})
</script>
