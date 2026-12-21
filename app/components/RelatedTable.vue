<template>
  <DataTable
    v-if="rows.length"
    :columns="columns"
    :rows="rows"
    row-key="name"
    dense
    caption="Technologies that appear alongside this one, in the order the API returns them. A value from 0 to 100 is an emergence score. A value between -1 and 1 is a correlation."
    aria-label="Related technologies"
  >
    <template #cell-name="{ row }">
      <span class="inline-flex items-center gap-2">
        <TechIcon :name="row.name as string" size="sm" />
        <NuxtLink :to="trendPath(row.name as string)" class="hover:text-accent hover:underline">
          {{ row.name }}
        </NuxtLink>
      </span>
    </template>
  </DataTable>
  <p v-else class="text-text-muted text-sm">No related technologies yet.</p>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { TrendDetail } from '../types'
import DataTable, { type DataTableColumn } from './DataTable.vue'
import TechIcon from './TechIcon.vue'
import { trendPath } from '../utils/trendPath'

const props = defineProps<{ related: TrendDetail['related'] }>()

const columns: DataTableColumn[] = [
  { key: 'name', label: 'Technology' },
  { key: 'value', label: 'Value', numeric: true },
]

// Values are not sorted: the list mixes two measures, so one order would hide the other.
const rows = computed(() =>
  props.related.map((r) => ({ name: r.name, value: Number(r.score.toFixed(2)) })),
)
</script>
