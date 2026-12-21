<template>
  <article data-test="brief">
    <header class="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div class="min-w-0">
        <h2 class="flex items-center gap-3 text-2xl font-bold tracking-tight">
          <TechIcon :name="trend.name" size="lg" />
          <span class="break-words">{{ trend.name }}</span>
        </h2>
        <p class="text-text-muted mt-1 text-xs tabular-nums" data-test="identity-meta">
          <span v-if="phase">Phase: {{ phase }} · </span>Updated
          {{ formatDateUTC(trend.calculated_at) }}
          UTC
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-3 text-sm">
        <WatchlistToggle :name="trend.name" />
        <NuxtLink
          :to="`/tools/compare?t=${encodeURIComponent(trend.name)}`"
          class="text-accent flex min-h-11 items-center hover:underline md:min-h-0"
          data-test="compare-link"
        >
          Compare
        </NuxtLink>
        <button
          type="button"
          class="text-accent min-h-11 hover:underline md:min-h-0"
          data-test="copy-link"
          @click="copyLink"
        >
          Copy link
        </button>
        <NuxtLink
          :to="trendPath(trend.name)"
          class="text-accent flex min-h-11 items-center hover:underline md:min-h-0"
        >
          Full details
        </NuxtLink>
      </div>
    </header>

    <StatStrip class="mb-4">
      <Stat label="Emergence score" :value="formatScore(trend.score)" unit="/ 100" />
      <Stat label="Mentions" :value="formatCount(trend.mentions)" />
      <Stat
        label="Sources"
        :value="trend.sources.length"
        :caption="trend.sources.join(', ') || undefined"
      />
      <Stat label="Growth, week over week" :value="null">
        <template #delta><Delta :value="trend.growth_pct" /></template>
      </Stat>
    </StatStrip>
    <p class="doc-callout mb-10 text-sm">
      Scores run from 0 to 100.
      <NuxtLink to="/about#score" class="text-accent hover:underline"
        >How the score is built</NuxtLink
      >
    </p>

    <div class="space-y-12">
      <DocSection id="history" title="Score history" number="1">
        <figure v-if="history.length > 1">
          <div class="h-56 sm:h-64">
            <ClientOnly>
              <LineChart
                :labels="labels"
                :values="values"
                :title="`Score history of ${trend.name}`"
                unit="/ 100"
                :y-min="0"
                :y-max="100"
              />
              <template #fallback><SkeletonChart height="100%" /></template>
            </ClientOnly>
          </div>
          <figcaption class="text-text-muted mt-2 text-xs">
            Figure 1. Emergence score of {{ trend.name }}, {{ range }}.
          </figcaption>
          <details class="mt-4">
            <summary class="text-accent cursor-pointer text-sm hover:underline">
              Show the values
            </summary>
            <div class="mt-3 overflow-x-auto">
              <DataTable
                :columns="historyColumns"
                :rows="historyRows"
                row-key="key"
                dense
                aria-label="Score history values"
              />
            </div>
          </details>
        </figure>
        <EmptyState
          v-else
          title="Not enough history yet"
          description="A trend line appears once there are at least two scores."
        />
      </DocSection>

      <DocSection id="why" title="Why this score" number="2">
        <p v-if="detail.explanation" class="doc-callout mb-6 text-sm" data-test="explanation">
          {{ detail.explanation }}
        </p>
        <ScoreBreakdown v-if="detail.breakdown" :breakdown="detail.breakdown" />
        <p v-if="!detail.explanation && !detail.breakdown" class="text-text-muted text-sm">
          No breakdown is available for this technology yet.
        </p>
      </DocSection>

      <DocSection id="context" title="Posts and related technologies" number="3">
        <h3 class="text-text mb-2 text-base font-semibold">Top posts</h3>
        <div v-if="detail.posts?.length" class="overflow-x-auto">
          <DataTable
            :columns="postColumns"
            :rows="postRows"
            row-key="url"
            dense
            aria-label="Top posts"
          >
            <template #cell-text="{ row }">
              <a
                :href="row.url as string"
                target="_blank"
                rel="noopener noreferrer"
                class="hover:text-accent line-clamp-2 break-words hover:underline"
              >
                {{ row.text }}<span class="sr-only"> (opens in a new tab)</span>
              </a>
            </template>
          </DataTable>
        </div>
        <p v-else class="text-text-muted text-sm">No posts collected yet.</p>

        <h3 class="text-text mt-8 mb-2 text-base font-semibold">Related technologies</h3>
        <div v-if="detail.related?.length" class="overflow-x-auto">
          <DataTable
            :columns="relatedColumns"
            :rows="relatedRows"
            row-key="name"
            dense
            caption="Technologies that appear alongside this one, in the order the API returns them. A value from 0 to 100 is an emergence score. A value between -1 and 1 is a correlation."
          >
            <template #cell-name="{ row }">
              <span class="inline-flex items-center gap-2">
                <TechIcon :name="row.name as string" size="sm" />
                <NuxtLink
                  :to="trendPath(row.name as string)"
                  class="hover:text-accent hover:underline"
                >
                  {{ row.name }}
                </NuxtLink>
              </span>
            </template>
          </DataTable>
        </div>
        <p v-else class="text-text-muted text-sm">No related technologies yet.</p>
      </DocSection>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { TrendDetail } from '../types'
import type { DataTableColumn } from './DataTable.vue'
import { formatCount, formatDateUTC, formatScore } from '../utils/formatTrend'
import { historyLabels, historyRange, postPointsLabel } from '../utils/techBrief'
import { trendPath } from '../utils/trendPath'

const props = defineProps<{ detail: TrendDetail }>()

const trend = computed(() => props.detail.trend)
const history = computed(() => props.detail.history ?? [])
const labels = computed(() => historyLabels(history.value))
const values = computed(() => history.value.map((h) => Math.round(h.score)))
const range = computed(() => historyRange(history.value))

const phase = computed(() => {
  const p = props.detail.lifecycle?.phase
  return p ? p.charAt(0).toUpperCase() + p.slice(1) : ''
})

const historyColumns: DataTableColumn[] = [
  { key: 'date', label: 'Date' },
  { key: 'score', label: 'Score', numeric: true },
  { key: 'mentions', label: 'Mentions', numeric: true },
]
const historyRows = computed(() =>
  history.value.map((h) => ({
    key: h.calculated_at,
    date: formatDateUTC(h.calculated_at),
    score: formatScore(h.score),
    mentions: formatCount(h.mentions),
  })),
)

const postColumns: DataTableColumn[] = [
  { key: 'source', label: 'Source', hideBelow: 'sm' },
  { key: 'text', label: 'Post' },
  { key: 'points', label: 'Points', numeric: true },
  { key: 'date', label: 'Collected', hideBelow: 'md' },
]
const postRows = computed(() =>
  (props.detail.posts ?? []).map((p) => ({
    url: p.url,
    source: p.source,
    text: p.description || p.url,
    points: p.stars ? `${formatCount(p.stars)} ${postPointsLabel(p.source)}` : 'n/a',
    date: formatDateUTC(p.collected_at),
  })),
)

const relatedColumns: DataTableColumn[] = [
  { key: 'name', label: 'Technology' },
  { key: 'value', label: 'Value', numeric: true },
]
const relatedRows = computed(() =>
  (props.detail.related ?? []).map((r) => ({ name: r.name, value: Number(r.score.toFixed(2)) })),
)

const toast = useToast()
const copyLink = async () => {
  try {
    await navigator.clipboard.writeText(window.location.href)
    toast.show('Link copied')
  } catch {
    toast.error('Could not copy the link.')
  }
}
</script>
