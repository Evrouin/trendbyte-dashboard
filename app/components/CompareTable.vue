<template>
  <DataTable
    :columns="columns"
    :rows="sorted"
    row-key="name"
    :sort="sort"
    :dir="dir"
    :caption="`Score is the latest emergence score (0-100). Change is the score difference ${caption}. Growth is week over week.`"
    aria-label="Side by side comparison"
    @update:sort="sort = $event"
    @update:dir="dir = $event"
  >
    <template #cell-name="{ row }">
      <div class="flex flex-col gap-0.5">
        <span class="inline-flex items-center gap-2">
          <svg width="20" height="8" viewBox="0 0 20 8" aria-hidden="true">
            <line
              x1="0"
              y1="4"
              x2="20"
              y2="4"
              :stroke="`var(${SERIES_VARS[colorIndex(row.name as string) % SERIES_VARS.length]})`"
              stroke-width="2.5"
              :stroke-dasharray="
                seriesStyle(colorIndex(row.name as string)).dash.join(' ') || undefined
              "
            />
          </svg>
          <TechIcon :name="row.name as string" size="sm" />
          <NuxtLink
            :to="trendPath(row.name as string)"
            class="text-text hover:text-accent font-medium hover:underline"
          >
            {{ row.name }}
          </NuxtLink>
        </span>
        <span v-if="row.status === 'error'" class="text-text-muted text-xs" data-test="row-error">
          No data. Could not load.
          <button
            type="button"
            class="text-accent min-h-11 hover:underline md:min-h-0"
            @click="$emit('retry', row.name as string)"
          >
            Retry
          </button>
        </span>
        <span
          v-else-if="row.status === 'notFound'"
          class="text-text-muted text-xs"
          data-test="row-notfound"
        >
          No data. This name is not tracked.
        </span>
        <span
          v-else-if="row.status === 'loading' || row.status === 'idle'"
          class="text-text-muted text-xs"
        >
          Loading
        </span>
      </div>
    </template>
    <template #cell-score="{ row }">{{ formatScore(row.score as number | null) }}</template>
    <template #cell-change="{ row }">{{ formatDelta(row.change as number | null) }}</template>
    <template #cell-growth="{ row }"><Delta :value="row.growth as number | null" /></template>
    <template #cell-mentions="{ row }">{{ formatCount(row.mentions as number | null) }}</template>
    <template #cell-sources="{ row }">{{ row.sources ?? 'n/a' }}</template>
    <template #cell-phase="{ row }">{{ phaseText(row.phase as string | null) }}</template>
    <template #cell-remove="{ row }">
      <button
        type="button"
        class="text-text-secondary hover:text-red min-h-11 min-w-11 px-2 text-sm hover:underline md:min-h-0"
        data-test="remove-row"
        @click="$emit('remove', row.name as string)"
      >
        Remove<span class="sr-only"> {{ row.name }}</span>
      </button>
    </template>
  </DataTable>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import DataTable, { type DataTableColumn } from './DataTable.vue'
import Delta from './Delta.vue'
import TechIcon from './TechIcon.vue'
import { SERIES_VARS, seriesStyle } from '../utils/chartTheme'
import type { CompareRow } from '../utils/compare'
import { formatCount, formatDelta, formatScore } from '../utils/formatTrend'
import { sortRows } from '../utils/sortRows'
import { trendPath } from '../utils/trendPath'

const props = defineProps<{
  rows: CompareRow[]
  /** Selection order, so each row keeps the color of its line. */
  order: string[]
  /** For example `over the last 30 days`. */
  caption: string
}>()
defineEmits<{ (e: 'remove', name: string): void; (e: 'retry', name: string): void }>()

const sort = ref('score')
const dir = ref<'asc' | 'desc'>('desc')

const columns: DataTableColumn[] = [
  { key: 'name', label: 'Technology', sortable: true },
  { key: 'score', label: 'Score', numeric: true, sortable: true },
  { key: 'change', label: 'Change', numeric: true, sortable: true, hideBelow: 'sm' },
  { key: 'growth', label: 'Growth', numeric: true, sortable: true },
  { key: 'mentions', label: 'Mentions', numeric: true, sortable: true, hideBelow: 'md' },
  { key: 'sources', label: 'Sources', numeric: true, sortable: true, hideBelow: 'md' },
  { key: 'phase', label: 'Phase', sortable: true, hideBelow: 'md' },
  { key: 'remove', label: 'Remove', class: 'w-px' },
]

const sorted = computed(() => sortRows(props.rows, sort.value, dir.value))
const colorIndex = (name: string) => Math.max(0, props.order.indexOf(name))
const phaseText = (p: string | null) => (p ? p.charAt(0).toUpperCase() + p.slice(1) : 'n/a')
</script>
