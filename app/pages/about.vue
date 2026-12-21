<template>
  <div>
    <h1 class="mb-2 text-3xl font-extrabold">About the data</h1>
    <p class="text-text-secondary mb-8">
      How scores, predictions and sources work, as reported by the API.
    </p>

    <LoadingRegion
      :loading="loading"
      :refreshing="refreshing"
      :error="error"
      :empty="!data"
      empty-message="No methodology information available."
      @retry="refresh"
    >
      <template #skeleton>
        <div class="space-y-6">
          <SkeletonCard :lines="5" padding="p-5" />
          <SkeletonCard :lines="4" padding="p-5" />
          <SkeletonTable :rows="4" :cols="3" />
        </div>
      </template>

      <AboutContent v-if="data" :data="data" />
    </LoadingRegion>
  </div>
</template>

<script setup lang="ts">
import type { MethodologyResponse } from '~/types'

useHead({ title: 'About the data — TrendByte' })
useSeoMeta({
  title: 'About the data — TrendByte',
  description: 'How TrendByte computes scores and predictions, and where its data comes from.',
})

const { data, error, loading, refreshing, refresh } = useApiRequest<MethodologyResponse>(
  'methodology',
  '/api/methodology',
)
</script>
