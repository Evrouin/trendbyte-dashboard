<template>
  <div>
    <PageHeader title="Rising stars" :lead="lead">
      <template v-if="asOfText" #meta>Predictions from {{ asOfText }} UTC</template>
    </PageHeader>

    <div v-if="PREDICTIONS_EXPERIMENTAL" class="doc-callout mb-6 text-sm" data-test="experimental">
      Experimental. These predictions are new and still being evaluated.
    </div>

    <div v-if="evidence" class="doc-callout mb-8 text-sm" data-test="evidence">
      <p class="text-text">
        Track record of <span class="font-mono text-xs">{{ evidence.model }}</span
        >: {{ evidence.text }}.
        <NuxtLink to="/track-record" class="text-accent hover:underline">
          Full track record
        </NuxtLink>
      </p>
      <p v-if="evidence.small" class="text-text-muted mt-1 text-xs" data-test="small-sample">
        Small sample: treat these figures as provisional.
      </p>
    </div>

    <LoadingRegion
      :loading="loading"
      :refreshing="refreshing"
      :error="error"
      :empty="!predictions.length"
      empty-message="No predictions yet. Check back soon."
      @retry="refresh"
    >
      <template #skeleton><SkeletonTable :rows="8" :cols="5" /></template>
      <PredictionsTable :predictions="predictions" :base-rate="meta.base_rate" />
    </LoadingRegion>
  </div>
</template>

<script setup lang="ts">
import type { MethodologyResponse, TrackRecordResponse } from '~/types'
import { useTrendsStore, trendsKeys } from '~/stores/trends'
import { PREDICTIONS_EXPERIMENTAL } from '~/utils/experimental'
import { formatAsOf } from '~/utils/predictionStrength'
import { evidenceFor } from '~/utils/predictionsTable'

useHead({ title: 'Rising stars — TrendByte' })

const LIMIT = 20
const store = useTrendsStore()
const key = trendsKeys.predictions(LIMIT)

const predictions = computed(() => store.getPredictions(LIMIT))
const error = computed(() => store.errorFor(key))
const loading = computed(() => !predictions.value.length && !error.value)
const refreshing = computed(() => predictions.value.length > 0 && store.isLoading(key))
const meta = computed(() => store.getPredictionsMeta(LIMIT))
const asOfText = computed(() => formatAsOf(meta.value.as_of))
const refresh = () => store.fetchPredictions(LIMIT, true)

// The horizon comes from the API, so the sentence never states a number the model does not use.
const { data: methodology } = useApiRequest<MethodologyResponse>('methodology', '/api/methodology')
const { data: record } = useApiRequest<TrackRecordResponse>('track-record', '/api/track-record', {
  params: { days: 90 },
})
const horizon = computed(() => methodology.value?.labels?.horizon_days ?? null)
const lead = computed(() =>
  horizon.value
    ? `Technologies the model expects to gain momentum in the next ${horizon.value} days.`
    : 'Technologies the model expects to gain momentum soon.',
)
// Without predictions there is no model to describe, so no record is shown that could later change.
const evidence = computed(() =>
  predictions.value.length
    ? evidenceFor(record.value, predictions.value[0]?.model_version ?? null)
    : null,
)

onMounted(() => store.fetchPredictions(LIMIT))
</script>
