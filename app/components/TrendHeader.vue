<template>
  <header class="mb-8" data-test="trend-header">
    <nav aria-label="Breadcrumb" class="text-text-secondary mb-3 text-sm">
      <NuxtLink to="/trends" class="hover:text-accent hover:underline">Trends</NuxtLink>
      <span aria-hidden="true"> / </span>
      <span class="text-text">{{ trend.name }}</span>
    </nav>

    <div class="flex flex-wrap items-start justify-between gap-4">
      <h1 class="flex min-w-0 items-center gap-3 text-3xl font-bold tracking-tight">
        <TechIcon :name="trend.name" size="lg" />
        <span class="break-words">{{ trend.name }}</span>
      </h1>
      <div class="flex flex-wrap items-center gap-3 text-sm">
        <WatchlistToggle :name="trend.name" />
        <button
          type="button"
          class="border-border text-text-secondary hover:text-accent min-h-11 rounded-md border px-3 py-1.5 transition md:min-h-0"
          aria-label="Copy link to this page"
          data-test="share"
          @click="share"
        >
          Share
        </button>
        <span class="sr-only" role="status" aria-live="polite" data-test="share-status">{{
          shareStatus
        }}</span>
      </div>
    </div>

    <StatStrip class="mt-6">
      <Stat label="Emergence score" :value="formatScore(trend.score)" unit="/ 100" />
      <Stat label="Growth, week over week" :value="null">
        <template #delta><Delta :value="trend.growth_pct" /></template>
      </Stat>
      <Stat
        label="Mentions"
        :value="formatCount(recent ?? trend.mentions)"
        :caption="previous !== null ? `${formatCount(previous)} in the week before` : undefined"
      />
      <Stat label="Phase" :value="phase" />
    </StatStrip>

    <p v-if="rank" class="text-text-secondary mt-4 text-sm tabular-nums" data-test="rank">
      Rank {{ rank }} of {{ rankOf }} among the top technologies on the Trends page.
    </p>
    <p class="text-text-muted mt-2 text-xs tabular-nums" data-test="updated">
      Updated {{ formatDateUTC(trend.calculated_at) }} UTC, score version {{ trend.score_version }}
    </p>

    <p v-if="detail.explanation" class="doc-callout mt-6 text-sm" data-test="explanation">
      {{ detail.explanation }}
    </p>
  </header>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { TrendDetail } from '../types'
import { formatCount, formatDateUTC, formatScore } from '../utils/formatTrend'

const props = defineProps<{
  detail: TrendDetail
  /** 1-based rank among the technologies on the Trends page, or null when it is not among them. */
  rank: number | null
  rankOf: number | null
}>()

const trend = computed(() => props.detail.trend)
const recent = computed(() => props.detail.breakdown?.recent_mentions ?? null)
const previous = computed(() => props.detail.breakdown?.previous_mentions ?? null)
const phase = computed(() => {
  const p = props.detail.lifecycle?.phase
  return p ? p.charAt(0).toUpperCase() + p.slice(1) : null
})

const toast = useToast()
const shareStatus = ref('')
const share = async () => {
  try {
    await navigator.clipboard.writeText(window.location.href)
    shareStatus.value = 'Link copied'
    toast.show('Link copied')
  } catch {
    shareStatus.value = ''
    toast.error('Could not copy the link.')
  }
}
</script>
