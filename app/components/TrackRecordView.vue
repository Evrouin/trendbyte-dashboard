<template>
  <div>
    <p class="text-text-secondary mb-6 text-sm" data-test="pending">
      Pending: {{ data.pending }} {{ data.pending === 1 ? 'prediction' : 'predictions' }} not yet
      resolved.
    </p>

    <div
      v-if="!data.models.length"
      class="glass-card text-text-muted mb-8 p-8 text-center text-sm"
      data-test="empty"
    >
      No predictions have resolved yet. Predictions take 7 days to resolve.
    </div>

    <section v-for="m in data.models" :key="m.model_version" class="mb-8" data-test="model">
      <h2 class="mb-3 text-lg font-bold">{{ m.model_version }}</h2>
      <div class="glass-card p-5">
        <dl class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <dt class="text-text-muted text-xs uppercase">Precision</dt>
            <dd class="text-xl font-bold">{{ formatRatio(m.precision) }}</dd>
            <dd class="text-text-secondary text-xs">
              {{ formatHitCounts(m.hits, m.resolved, m.precision) }}
            </dd>
          </div>
          <div>
            <dt class="text-text-muted text-xs uppercase">Base rate</dt>
            <dd class="text-xl font-bold">{{ formatRatio(m.base_rate) }}</dd>
          </div>
          <div>
            <dt class="text-text-muted text-xs uppercase">Lift</dt>
            <dd class="text-xl font-bold">{{ formatLift(m.lift) }}</dd>
          </div>
        </dl>

        <div v-if="m.weekly.length" class="mt-5">
          <h3 class="text-text-secondary mb-2 text-xs font-semibold uppercase">
            Weekly precision (%)
          </h3>
          <div class="h-48">
            <BarChart
              :labels="weeklyChartSeries(m.weekly).labels"
              :values="weeklyChartSeries(m.weekly).values"
              :title="`${m.model_version} weekly precision`"
            />
          </div>
          <ul class="sr-only">
            <li v-for="w in m.weekly" :key="w.week">
              {{ formatWeek(w) }} ({{ formatRatio(w.precision) }})
            </li>
          </ul>
        </div>
      </div>
    </section>

    <section v-if="data.recent.length" class="mb-8">
      <h2 class="text-text-secondary mb-3 text-sm font-semibold uppercase">
        Recent resolved predictions
      </h2>
      <div class="glass-card overflow-hidden">
        <div
          v-for="(r, i) in data.recent"
          :key="`${r.name}-${r.model_version}-${r.predicted_at}-${i}`"
          class="border-border flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-3 last:border-0"
          data-test="recent"
        >
          <span class="min-w-0 font-medium break-words">{{ r.name }}</span>
          <span class="text-text-muted text-xs">{{ r.model_version }}</span>
          <span class="text-text-muted text-xs">confidence {{ formatRatio(r.confidence) }}</span>
          <span
            class="ml-auto rounded-md px-2 py-0.5 text-xs font-medium"
            :class="r.hit ? 'bg-success/15 text-success' : 'bg-surface-hover text-text-secondary'"
          >
            {{ r.hit ? 'Hit' : 'Miss' }}
          </span>
        </div>
      </div>
    </section>

    <section v-if="data.definition">
      <h2 class="text-text-secondary mb-2 text-sm font-semibold uppercase">What counts as a hit</h2>
      <p class="text-text-secondary text-sm" data-test="definition">{{ data.definition }}</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { TrackRecordResponse } from '~/types'
import {
  formatHitCounts,
  formatLift,
  formatRatio,
  formatWeek,
  weeklyChartSeries,
} from '~/utils/trackRecord'

defineProps<{ data: TrackRecordResponse }>()
</script>
