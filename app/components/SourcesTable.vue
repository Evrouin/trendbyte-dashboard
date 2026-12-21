<template>
  <div v-if="rows.length">
    <DataTable
      :columns="columns"
      :rows="rows"
      row-key="source"
      dense
      caption="Posts counted are the top posts shown on this page, not all mentions."
      aria-label="Sources"
    />
  </div>
  <p v-else class="text-text-muted text-sm">No sources listed yet.</p>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { TrendDetail } from '../types'
import DataTable, { type DataTableColumn } from './DataTable.vue'

const props = defineProps<{
  sources: string[]
  posts: TrendDetail['posts']
}>()

const columns: DataTableColumn[] = [
  { key: 'source', label: 'Source' },
  { key: 'posts', label: 'Top posts', numeric: true },
]

const rows = computed(() => {
  const counts = new Map<string, number>()
  for (const p of props.posts) counts.set(p.source, (counts.get(p.source) ?? 0) + 1)
  const names = [...new Set([...props.sources, ...counts.keys()])]
  return names.map((source) => ({ source, posts: counts.get(source) ?? 0 }))
})
</script>
