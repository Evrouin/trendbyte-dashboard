<template>
  <div class="max-w-6xl">
    <header class="mb-8">
      <h1 class="text-text text-3xl font-bold tracking-tight">About the data</h1>
      <p class="text-text-secondary mt-2 max-w-prose text-sm leading-relaxed">
        How scores and predictions are computed, and where the data comes from.
      </p>
    </header>

    <LoadingRegion
      :loading="loading"
      :refreshing="refreshing"
      :error="error"
      :empty="!data"
      empty-message="No methodology information available."
      @retry="refresh"
    >
      <template #skeleton>
        <div class="animate-pulse space-y-12" aria-hidden="true">
          <div class="flex flex-wrap gap-6">
            <div class="bg-surface-hover h-4 w-48 rounded" />
            <div class="bg-surface-hover h-4 w-36 rounded" />
            <div class="bg-surface-hover h-4 w-40 rounded" />
          </div>
          <div v-for="n in 4" :key="n" class="max-w-4xl space-y-3">
            <div class="border-border flex items-center gap-3 border-b pb-2">
              <div class="bg-surface-hover h-4 w-4 rounded" />
              <div class="bg-surface-hover h-5 w-48 rounded" />
            </div>
            <div class="bg-surface-hover h-3 w-full rounded" />
            <div class="bg-surface-hover h-3 w-11/12 rounded" />
            <div class="bg-surface-hover h-3 w-2/3 rounded" />
          </div>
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
