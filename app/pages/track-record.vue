<template>
  <div>
    <header class="mb-10">
      <h1 class="text-3xl font-extrabold tracking-tight">Track Record</h1>
      <p class="text-text-secondary mt-2">
        Resolved predictions over the last {{ data?.days ?? DAYS }} days
      </p>
      <p v-if="data" class="text-text-muted mt-1 text-xs" data-test="as-of">
        As of {{ formatDate(data.generated_at) }}
      </p>
    </header>

    <LoadingRegion
      :loading="loading"
      :refreshing="refreshing"
      :error="error"
      :empty="!data"
      @retry="retry"
    >
      <template #skeleton>
        <div class="animate-pulse space-y-10" aria-hidden="true">
          <div class="border-border border-l-[3px] pl-4">
            <div class="bg-surface-hover mb-2 h-3 w-full max-w-prose rounded" />
            <div class="bg-surface-hover h-3 w-2/3 rounded" />
          </div>
          <div v-for="n in 2" :key="n">
            <div class="border-border mb-5 border-b pb-3">
              <div class="bg-surface-hover h-5 w-40 rounded" />
            </div>
            <div v-if="n === 2" class="bg-surface-hover mb-4 h-56 rounded" />
            <div class="bg-surface-hover mb-2 h-4 w-full rounded" />
            <div class="bg-surface-hover mb-2 h-4 w-full rounded" />
            <div class="bg-surface-hover h-4 w-3/4 rounded" />
          </div>
        </div>
      </template>

      <TrackRecordView v-if="data" :data="data" />
    </LoadingRegion>
  </div>
</template>

<script setup lang="ts">
import type { TrackRecordResponse } from '~/types'
import { formatDate } from '~/utils/trackRecord'

const DAYS = 90
const description =
  'How past TrendByte predictions turned out: hits, precision, base rate and lift per model version.'

useHead({ title: 'Track Record — TrendByte' })
useSeoMeta({
  title: 'Track Record — TrendByte',
  description,
  ogTitle: 'Track Record — TrendByte',
  ogDescription: description,
})

const { data, loading, refreshing, error, retry } = useApiRequest<TrackRecordResponse>(
  'track-record',
  '/api/track-record',
  { params: { days: DAYS } },
)
</script>
