<template>
  <div v-if="posts.length">
    <DataTable :columns="columns" :rows="visible" row-key="url" dense aria-label="Top posts">
      <template #cell-text="{ row }">
        <a
          :href="row.url as string"
          target="_blank"
          rel="noopener noreferrer"
          class="hover:text-accent line-clamp-2 break-words hover:underline"
        >
          {{ row.text }}<span class="sr-only"> (opens in a new tab)</span>
        </a>
      </template>
    </DataTable>
    <button
      v-if="rows.length > initial"
      type="button"
      class="text-accent mt-3 min-h-11 text-sm hover:underline md:min-h-0"
      :aria-expanded="showAll"
      data-test="toggle"
      @click="showAll = !showAll"
    >
      {{ showAll ? 'Show fewer' : `Show all ${rows.length}` }}
    </button>
  </div>
  <p v-else class="text-text-muted text-sm">No posts collected yet.</p>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { TrendDetail } from '../types'
import DataTable, { type DataTableColumn } from './DataTable.vue'
import { formatCount, formatDateUTC } from '../utils/formatTrend'
import { postPointsLabel } from '../utils/techBrief'

const props = withDefaults(defineProps<{ posts: TrendDetail['posts']; initial?: number }>(), {
  initial: 5,
})

const showAll = ref(false)

const columns: DataTableColumn[] = [
  { key: 'source', label: 'Source', hideBelow: 'sm' },
  { key: 'text', label: 'Post' },
  { key: 'points', label: 'Points', numeric: true, class: 'whitespace-nowrap' },
  { key: 'date', label: 'Collected', hideBelow: 'md' },
]

const rows = computed(() =>
  props.posts.map((p) => ({
    url: p.url,
    source: p.source,
    text: p.description || p.url,
    points: p.stars ? `${formatCount(p.stars)} ${postPointsLabel(p.source)}` : 'n/a',
    date: formatDateUTC(p.collected_at),
  })),
)
const visible = computed(() => (showAll.value ? rows.value : rows.value.slice(0, props.initial)))
</script>
