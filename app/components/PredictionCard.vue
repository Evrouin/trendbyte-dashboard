<template>
  <div
    class="hover:border-accent/30 transition"
    :class="
      variant === 'card'
        ? 'glass-card flex items-start gap-4 p-5'
        : 'border-border flex flex-wrap items-center gap-2 border-b px-5 py-4 last:border-0 md:gap-4'
    "
    data-test="prediction-card"
  >
    <TechIcon v-if="variant === 'card'" :name="prediction.name" size="md" />
    <div class="min-w-0" :class="variant === 'card' ? 'flex-1' : 'contents'">
      <div class="flex flex-wrap items-center gap-2" :class="variant === 'row' && 'contents'">
        <NuxtLink
          :to="trendPath(prediction.name)"
          class="flex items-center gap-1.5 font-bold hover:underline"
          :class="variant === 'card' ? 'text-lg' : 'text-accent'"
        >
          <TechIcon v-if="variant === 'row'" :name="prediction.name" size="sm" />
          {{ prediction.name }}
        </NuxtLink>
        <span
          class="rounded-full px-2.5 py-0.5 text-xs font-semibold"
          :class="STRENGTH_CLASS[strength]"
          data-test="strength-chip"
        >
          {{ STRENGTH_LABEL[strength] }}
        </span>
        <span class="text-text-secondary text-xs" data-test="probability">
          {{ (prediction.confidence * 100).toFixed(0) }}%
          <template v-if="timesRate"> · {{ timesRate }}</template>
        </span>
        <NuxtLink
          v-if="prediction.model_version"
          to="/track-record"
          class="border-border-subtle bg-surface-hover text-text-secondary hover:text-accent rounded-md border px-2 py-0.5 text-[10px]"
          data-test="model-chip"
        >
          {{ prediction.model_version }}
        </NuxtLink>
        <span
          v-if="PREDICTIONS_EXPERIMENTAL"
          class="bg-purple/20 text-purple rounded-full px-2 py-0.5 text-[10px] font-semibold"
          data-test="experimental-tag"
        >
          Experimental
        </span>
      </div>
      <ul
        v-if="details.length"
        class="flex flex-wrap gap-1.5"
        :class="variant === 'card' ? 'mt-2' : 'w-full'"
        data-test="reasons"
      >
        <li
          v-for="line in details"
          :key="line"
          class="border-border-subtle bg-surface-hover text-text-secondary rounded-md border px-2 py-0.5 text-xs"
        >
          {{ line }}
        </li>
      </ul>
      <p v-if="variant === 'card'" class="text-text-muted mt-2 text-xs">
        Spotted {{ formatRelative(prediction.predicted_at) }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { ConfidenceLabel, Prediction } from '../types'
import { trendPath } from '../utils/trendPath'
import { PREDICTIONS_EXPERIMENTAL } from '../utils/experimental'
import { formatTimesBaseRate, predictionDetails } from '../utils/predictionStrength'

const props = withDefaults(
  defineProps<{
    prediction: Prediction
    strength: ConfidenceLabel
    baseRate?: number | null
    variant?: 'card' | 'row'
  }>(),
  { baseRate: null, variant: 'card' },
)

const STRENGTH_LABEL: Record<ConfidenceLabel, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
}
const STRENGTH_CLASS: Record<ConfidenceLabel, string> = {
  high: 'bg-success/30 text-success',
  medium: 'bg-yellow/30 text-yellow',
  low: 'bg-accent/20 text-accent',
}

const timesRate = computed(() => formatTimesBaseRate(props.prediction.confidence, props.baseRate))
const details = computed(() => predictionDetails(props.prediction))

const formatRelative = (date: string) => {
  const days = Math.floor((Date.now() - new Date(date).getTime()) / 86400000)
  if (!Number.isFinite(days)) return ''
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  return `${days}d ago`
}
</script>
