<template>
  <DataTable
    :columns="columns"
    :rows="sorted"
    row-key="name"
    :sort="sort"
    :dir="dir"
    caption="Change is the difference between the first and last score in the loaded history. Growth is week over week."
    aria-label="Your watchlist"
    @update:sort="sort = $event"
    @update:dir="dir = $event"
  >
    <template #cell-name="{ row }">
      <div class="flex flex-col gap-0.5">
        <span class="inline-flex items-center gap-2">
          <TechIcon :name="(row as WatchlistRow).name" size="sm" />
          <NuxtLink
            :to="trendPath((row as WatchlistRow).name)"
            class="text-text hover:text-accent font-medium hover:underline"
          >
            {{ (row as WatchlistRow).name }}
          </NuxtLink>
        </span>
        <span
          v-if="(row as WatchlistRow).status === 'error'"
          class="text-text-muted text-xs"
          data-test="row-error"
        >
          Could not load.
          <button
            type="button"
            class="text-accent min-h-11 hover:underline md:min-h-0"
            @click="$emit('retry', (row as WatchlistRow).name)"
          >
            Retry
          </button>
        </span>
        <span
          v-else-if="(row as WatchlistRow).status === 'notFound'"
          class="text-text-muted text-xs"
          data-test="row-notfound"
        >
          No data yet for this name.
        </span>
        <span
          v-else-if="
            (row as WatchlistRow).status === 'loading' || (row as WatchlistRow).status === 'idle'
          "
          class="text-text-muted text-xs"
        >
          Loading
        </span>
      </div>
    </template>

    <template #cell-trend="{ row }">
      <SparkLine
        v-if="(row as WatchlistRow).history.length"
        :values="(row as WatchlistRow).history"
        :width="80"
        :height="24"
        :aria-label="sparkLabel((row as WatchlistRow).history)"
      />
      <span v-else class="text-text-muted">n/a</span>
    </template>

    <template #cell-score="{ row }">{{ formatScore((row as WatchlistRow).score) }}</template>
    <template #cell-change="{ row }">{{ formatDelta((row as WatchlistRow).change) }}</template>
    <template #cell-growth="{ row }"><Delta :value="(row as WatchlistRow).growth" /></template>
    <template #cell-mentions="{ row }">{{ formatCount((row as WatchlistRow).mentions) }}</template>
    <template #cell-phase="{ row }">{{ phaseText((row as WatchlistRow).phase) }}</template>

    <template #cell-remove="{ row }">
      <button
        type="button"
        class="text-text-secondary hover:text-red min-h-11 min-w-11 px-2 text-sm hover:underline md:min-h-0"
        data-test="remove"
        @click="$emit('remove', (row as WatchlistRow).name)"
      >
        Remove<span class="sr-only"> {{ (row as WatchlistRow).name }}</span>
      </button>
    </template>
  </DataTable>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import DataTable, { type DataTableColumn } from './DataTable.vue'
import Delta from './Delta.vue'
import SparkLine from './SparkLine.vue'
import TechIcon from './TechIcon.vue'
import { formatCount, formatDelta, formatScore } from '../utils/formatTrend'
import { sortRows } from '../utils/sortRows'
import { trendPath } from '../utils/trendPath'
import { sparkLabel, type WatchlistRow } from '../utils/watchlist'

const props = defineProps<{ rows: WatchlistRow[] }>()
defineEmits<{ (e: 'remove', name: string): void; (e: 'retry', name: string): void }>()

const sort = ref('growth')
const dir = ref<'asc' | 'desc'>('desc')

const columns: DataTableColumn[] = [
  { key: 'name', label: 'Technology', sortable: true },
  { key: 'trend', label: 'Trend', hideBelow: 'sm' },
  { key: 'score', label: 'Score (0-100)', numeric: true, sortable: true },
  { key: 'change', label: 'Change', numeric: true, sortable: true, hideBelow: 'sm' },
  { key: 'growth', label: 'Growth', numeric: true, sortable: true },
  { key: 'mentions', label: 'Mentions', numeric: true, sortable: true, hideBelow: 'md' },
  { key: 'phase', label: 'Phase', sortable: true, hideBelow: 'md' },
  { key: 'remove', label: 'Remove', class: 'w-px' },
]

const sorted = computed(() => sortRows(props.rows, sort.value, dir.value))

const phaseText = (p: string | null) => (p ? p.charAt(0).toUpperCase() + p.slice(1) : 'n/a')
</script>
