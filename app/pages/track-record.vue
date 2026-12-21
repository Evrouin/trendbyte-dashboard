<template>
  <div>
    <h1 class="mb-2 text-3xl font-extrabold">Track Record</h1>
    <p class="text-text-secondary mb-8">
      How past predictions turned out, per model version, over the last {{ DAYS }} days.
    </p>

    <LoadingRegion
      :loading="loading"
      :refreshing="refreshing"
      :error="error"
      :empty="!data"
      @retry="retry"
    >
      <template #skeleton>
        <SkeletonCard :lines="3" padding="p-5" class="mb-6" />
        <SkeletonChart height="220px" />
      </template>

      <TrackRecordView v-if="data" :data="data" />
    </LoadingRegion>
  </div>
</template>

<script setup lang="ts">
import type { TrackRecordResponse } from '~/types'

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
