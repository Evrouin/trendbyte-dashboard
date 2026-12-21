<template>
  <DataTable
    :columns="columns"
    :rows="sorted"
    row-key="name"
    :sort="sort"
    :dir="dir"
    :dense="compact"
    :caption="caption"
    aria-label="Predictions"
    @update:sort="sort = $event"
    @update:dir="dir = $event"
  >
    <template #cell-name="{ row }">
      <span class="inline-flex items-center gap-2">
        <TechIcon :name="row.name as string" size="sm" />
        <NuxtLink
          :to="trendPath(row.name as string)"
          class="text-text hover:text-accent font-medium hover:underline"
        >
          {{ row.name }}
        </NuxtLink>
      </span>
    </template>
    <template #cell-strength="{ row }">{{ row.strength ?? 'n/a' }}</template>
    <template #cell-probability="{ row }">{{
      probabilityText(row.probability as number)
    }}</template>
    <template #cell-times="{ row }">
      {{ row.times === null ? 'n/a' : `${(row.times as number).toFixed(1)}x` }}
    </template>
    <template #cell-why="{ row }">
      <span class="text-text-secondary">{{ row.why || 'n/a' }}</span>
    </template>
    <template #cell-model="{ row }">
      <span class="font-mono text-xs">{{ row.model ?? 'n/a' }}</span>
    </template>
  </DataTable>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Prediction } from '../types'
import DataTable, { type DataTableColumn } from './DataTable.vue'
import TechIcon from './TechIcon.vue'
import { buildPredictionRows, probabilityText, sharedModel } from '../utils/predictionsTable'
import { sortRows } from '../utils/sortRows'
import { trendPath } from '../utils/trendPath'

const props = withDefaults(
  defineProps<{
    predictions: Prediction[]
    baseRate?: number | null
    /** A shorter table for the overview: no reasons or dates. */
    compact?: boolean
  }>(),
  { baseRate: null, compact: false },
)

const rows = computed(() => buildPredictionRows(props.predictions, props.baseRate))

const sort = ref('rank')
const dir = ref<'asc' | 'desc'>('asc')
const sorted = computed(() => sortRows(rows.value, sort.value, dir.value))

const hasStrength = computed(() => rows.value.some((r) => r.strength !== null))
const model = computed(() => sharedModel(rows.value))
const mixedModels = computed(() => rows.value.length > 0 && model.value === null)

const columns = computed<DataTableColumn[]>(() => [
  { key: 'rank', label: 'Rank', numeric: true, sortable: true },
  { key: 'name', label: 'Technology', sortable: true },
  ...(hasStrength.value ? [{ key: 'strength', label: 'Strength' }] : []),
  { key: 'probability', label: 'Probability', numeric: true, sortable: true },
  ...(props.baseRate
    ? [{ key: 'times', label: 'Vs base rate', numeric: true, hideBelow: 'sm' as const }]
    : []),
  ...(props.compact ? [] : [{ key: 'predicted', label: 'Predicted', hideBelow: 'md' as const }]),
  ...(props.compact ? [] : [{ key: 'why', label: 'Why', hideBelow: 'lg' as const }]),
  ...(mixedModels.value ? [{ key: 'model', label: 'Model', hideBelow: 'md' as const }] : []),
])

const caption = computed(() => {
  const parts: string[] = []
  if (model.value) parts.push(`All predictions come from model ${model.value}.`)
  if (!hasStrength.value) parts.push('Ranked by probability.')
  if (props.baseRate)
    parts.push(
      `Probability is the model's estimate. "Vs base rate" compares it with the usual rate of ${probabilityText(props.baseRate)}.`,
    )
  return parts.join(' ')
})
</script>
