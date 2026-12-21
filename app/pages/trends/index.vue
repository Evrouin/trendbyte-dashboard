<template>
  <div>
    <PageHeader
      title="Trends"
      :lead="`Technologies ranked by emergence score over the last ${days} days.`"
    >
      <template v-if="freshness" #meta>{{ freshness }}</template>
      <template v-if="rows.length" #actions>
        <button
          type="button"
          class="text-accent min-h-11 hover:underline md:min-h-0"
          data-test="export"
          @click="exportCsv"
        >
          Download CSV
        </button>
      </template>
    </PageHeader>

    <div class="mb-6 flex flex-wrap items-end gap-x-6 gap-y-4">
      <div class="w-full min-w-0 sm:w-72">
        <label for="trend-search" class="text-text-muted mb-1 block text-xs">
          Search technologies
        </label>
        <input
          id="trend-search"
          v-model="q"
          type="search"
          placeholder="Search (press /)"
          autocomplete="off"
          class="border-border bg-surface text-text placeholder-text-muted focus:border-accent min-h-11 w-full rounded-lg border px-4 py-2 text-sm outline-none md:min-h-0"
        />
      </div>
      <SegmentedControl
        v-model="days"
        group-label="Time window"
        :options="[
          { value: '7', label: '7 days' },
          { value: '14', label: '14 days' },
          { value: '30', label: '30 days' },
        ]"
      />
      <div class="md:hidden">
        <label for="trend-sort" class="text-text-muted mb-1 block text-xs">Sort by</label>
        <select
          id="trend-sort"
          v-model="sort"
          class="border-border bg-surface text-text min-h-11 rounded-lg border px-3 py-2 text-sm"
        >
          <option value="score">Score</option>
          <option value="growth_pct">Growth</option>
          <option value="mentions">Mentions</option>
          <option value="name">Name</option>
        </select>
      </div>
      <div class="md:hidden">
        <label for="trend-dir" class="text-text-muted mb-1 block text-xs">Order</label>
        <select
          id="trend-dir"
          v-model="dir"
          class="border-border bg-surface text-text min-h-11 rounded-lg border px-3 py-2 text-sm"
        >
          <option value="desc">High to low</option>
          <option value="asc">Low to high</option>
        </select>
      </div>
    </div>

    <LoadingRegion
      :loading="loading"
      :refreshing="refreshing"
      :error="error"
      :empty="!loadedCount"
      empty-message="No trends found."
      @retry="retry"
    >
      <template #skeleton><SkeletonTable :rows="8" :cols="5" /></template>

      <DataTable
        v-if="rows.length"
        :columns="columns"
        :rows="rows"
        row-key="name"
        v-model:sort="sort"
        v-model:dir="dir"
        sticky-header
        :caption="`Emergence score is 0 to 100. Growth is week over week, capped at ±999%. Rank is by score among the ${loadedCount} loaded.`"
        aria-label="Trends ranked by emergence score"
      >
        <template #cell-rank="{ value }">
          <span class="text-text-secondary tabular-nums">{{ value }}</span>
        </template>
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
        <template #cell-score="{ row }">
          <span class="inline-flex items-center justify-end gap-3">
            <span
              class="bg-surface-hover hidden h-1.5 w-16 overflow-hidden rounded-sm sm:inline-block"
              aria-hidden="true"
            >
              <span
                class="bg-accent-dim block h-full"
                :style="{ width: `${Math.min(100, Math.max(0, row.score as number))}%` }"
              />
            </span>
            <span>{{ formatScore(row.score as number) }}</span>
          </span>
        </template>
        <template #cell-growth_pct="{ row }"><Delta :value="row.growth_pct as number" /></template>
        <template #cell-mentions="{ row }">{{ formatCount(row.mentions as number) }}</template>
        <template #cell-sources="{ row }">
          <span class="md:hidden">{{ (row.sources as string[]).length }}</span>
          <span class="text-text-secondary hidden md:inline">{{
            (row.sources as string[]).join(', ')
          }}</span>
        </template>
      </DataTable>

      <EmptyState v-else title="No technologies match your search" role="status">
        <template #actions>
          <button
            type="button"
            class="text-accent min-h-11 hover:underline md:min-h-0"
            @click="q = ''"
          >
            Clear search
          </button>
        </template>
      </EmptyState>

      <div class="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p class="text-text-muted tabular-nums" data-test="showing">
          {{ showingText(rows.length, loadedCount, total, canShowMore(loadedCount, limit), days) }}
        </p>
        <button
          v-if="canShowMore(loadedCount, limit)"
          type="button"
          class="text-accent min-h-11 hover:underline md:min-h-0"
          data-test="more"
          @click="limit = nextLimit(limit)"
        >
          Show {{ PAGE_SIZE }} more
        </button>
      </div>
    </LoadingRegion>
  </div>
</template>

<script setup lang="ts">
import type { Trend } from '~/types'
import type { DataTableColumn } from '~/components/DataTable.vue'
import { queryEnum, queryString, useQueryState } from '~/composables/useQueryState'
import { formatCount, formatScore } from '~/utils/formatTrend'
import { trendPath } from '~/utils/trendPath'
import {
  PAGE_SIZE,
  SORT_KEYS,
  WINDOWS,
  buildTrendRows,
  canShowMore,
  nextLimit,
  showingText,
  trendsCsv,
} from '~/utils/trendsList'

useHead({ title: 'Trends — TrendByte' })

const freshness = useFreshnessLabel()

// Search, window and sort live in the URL, so a view can be shared and survives a reload.
const q = useQueryState('q', queryString())
const days = useQueryState('days', queryEnum(WINDOWS, '7'))
const sort = useQueryState('sort', queryEnum(SORT_KEYS, 'score'))
const dir = useQueryState('dir', queryEnum(['asc', 'desc'] as const, 'desc'))
const limit = ref(PAGE_SIZE)

const { data, error, loading, refreshing, retry } = useApiRequest<{
  trends: Trend[]
  count: number
}>('trends-list', '/api/trends', {
  params: computed(() => ({ days: Number(days.value), limit: limit.value })),
})

const { data: stats } = useApiRequest<{ total_trends: number }>('trends-total', '/api/stats')
const total = computed(() => stats.value?.total_trends ?? null)

const loadedCount = computed(() => data.value?.trends?.length ?? 0)
const rows = computed(() =>
  buildTrendRows(data.value?.trends ?? [], q.value, sort.value, dir.value),
)

const columns: DataTableColumn[] = [
  { key: 'rank', label: 'Rank', numeric: true },
  { key: 'name', label: 'Technology', sortable: true },
  { key: 'score', label: 'Score (0-100)', numeric: true, sortable: true },
  { key: 'growth_pct', label: 'Growth', numeric: true, sortable: true },
  { key: 'mentions', label: 'Mentions', numeric: true, sortable: true, hideBelow: 'sm' },
  { key: 'sources', label: 'Sources' },
]

const exportCsv = () => {
  const blob = new Blob([trendsCsv(rows.value)], { type: 'text/csv' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'trends.csv'
  a.click()
  URL.revokeObjectURL(a.href)
}

const focusSearch = (e: KeyboardEvent) => {
  const tag = (document.activeElement as HTMLElement | null)?.tagName
  if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
    e.preventDefault()
    document.getElementById('trend-search')?.focus()
  }
}
onMounted(() => document.addEventListener('keydown', focusSearch))
onBeforeUnmount(() => document.removeEventListener('keydown', focusSearch))
</script>
