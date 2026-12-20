<template>
  <div v-if="data" class="text-sm">
    <div class="mb-1 flex flex-wrap gap-1">
      <TrendBadges
        :sources="data.trend.sources"
        :growth-pct="data.trend.growth_pct"
        :lifecycle="lifecycle"
      />
    </div>
    <p class="text-text-secondary">
      Score:
      <span class="text-text font-semibold">{{
        Math.round(data.trend.score).toLocaleString()
      }}</span>
      · {{ data.trend.mentions }} mentions
    </p>
  </div>

  <div v-else-if="loading" class="animate-pulse text-sm" aria-hidden="true">
    <div class="bg-surface-hover mb-2 h-4 w-32 rounded" />
    <div class="bg-surface-hover h-4 w-44 rounded" />
  </div>

  <p v-else-if="error" class="text-xs" role="alert">
    <span class="text-text-muted">
      {{ error.kind === 'not-found' ? 'No data for this technology yet.' : 'Could not load data.' }}
    </span>
    <button
      v-if="error.kind !== 'not-found'"
      class="text-accent ml-2 hover:underline"
      @click.prevent="retry"
    >
      Retry
    </button>
  </p>
</template>

<script setup lang="ts">
import type { TrendDetail } from '~/types'

const props = defineProps<{ name: string }>()

const { data, loading, error, retry } = useApiRequest<TrendDetail>(
  `watchlist-${props.name}`,
  `/api/trends/${toSlug(props.name)}`,
)

const lifecycle = computed(() => {
  if (!data.value) return ''
  const g = data.value.trend.growth_pct
  if (g > 10) return 'rising'
  if (g < -10) return 'declining'
  return 'stable'
})
</script>
