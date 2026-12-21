<template>
  <div>
    <h1 class="mb-2 flex flex-wrap items-center gap-3 text-3xl font-extrabold">
      Rising Stars
      <span
        v-if="PREDICTIONS_EXPERIMENTAL"
        class="bg-purple/20 text-purple rounded-full px-2 py-0.5 text-xs font-semibold"
      >
        Experimental
      </span>
    </h1>
    <p class="text-text-secondary mb-2">
      Technologies showing early signs of trending, detected by our ML model.
    </p>
    <p v-if="asOfText" class="text-text-muted mb-8 text-xs">Predictions from {{ asOfText }}</p>
    <div v-else class="mb-8" />

    <LoadingRegion
      :loading="loading"
      :refreshing="refreshing"
      :error="error"
      :empty="!predictions.length"
      empty-message="No rising stars detected yet. Data accumulates after multiple pipeline runs."
      @retry="refresh"
    >
      <template #skeleton>
        <div class="mb-8">
          <div class="bg-surface-hover mb-3 h-4 w-32 animate-pulse rounded" aria-hidden="true" />
          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <SkeletonCard v-for="n in 4" :key="n" :lines="4" padding="p-5" />
          </div>
        </div>
        <SkeletonList :rows="4" />
      </template>

      <div>
        <section v-if="highConfidence.length" class="mb-8">
          <h2 class="text-text-secondary mb-3 text-sm font-semibold uppercase">High Confidence</h2>
          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <PredictionCard
              v-for="r in highConfidence"
              :key="`${r.prediction.name}-${r.prediction.predicted_at}`"
              :prediction="r.prediction"
              :strength="r.strength"
              :base-rate="meta.base_rate"
            />
          </div>
        </section>

        <section v-if="others.length">
          <h2 class="text-text-secondary mb-3 text-sm font-semibold uppercase">Watch List</h2>
          <div class="glass-card overflow-hidden">
            <PredictionCard
              v-for="r in others"
              :key="`${r.prediction.name}-${r.prediction.predicted_at}`"
              :prediction="r.prediction"
              :strength="r.strength"
              :base-rate="meta.base_rate"
              variant="row"
            />
          </div>
        </section>
      </div>
    </LoadingRegion>
  </div>
</template>

<script setup lang="ts">
useHead({ title: 'Rising Stars — TrendByte' })
import { withStrength, formatAsOf } from '~/utils/predictionStrength'
import { PREDICTIONS_EXPERIMENTAL } from '~/utils/experimental'
import { useTrendsStore, trendsKeys } from '~/stores/trends'

const LIMIT = 20
const store = useTrendsStore()
const key = trendsKeys.predictions(LIMIT)

const predictions = computed(() => store.getPredictions(LIMIT))
const error = computed(() => store.errorFor(key))
const loading = computed(() => !predictions.value.length && !error.value)
const refreshing = computed(() => predictions.value.length > 0 && store.isLoading(key))

const meta = computed(() => store.getPredictionsMeta(LIMIT))
const asOfText = computed(() => formatAsOf(meta.value.as_of))

const ranked = computed(() => withStrength(predictions.value))
const highConfidence = computed(() => ranked.value.filter((r) => r.strength === 'high'))
const others = computed(() => ranked.value.filter((r) => r.strength !== 'high'))

const refresh = () => store.fetchPredictions(LIMIT, true)

onMounted(() => store.fetchPredictions(LIMIT))
</script>
