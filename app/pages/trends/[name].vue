<template>
  <div>
    <h1 v-if="status !== 'ok'" class="sr-only">{{ safeName }}</h1>
    <div v-if="status === 'loading' || status === 'idle'" aria-hidden="true" class="space-y-6">
      <Skeleton h="h-10" />
      <SkeletonCard :lines="4" padding="p-6" />
      <SkeletonChart height="280px" />
    </div>

    <EmptyState
      v-else-if="status === 'notFound'"
      :title="`No data for “${safeName}”`"
      description="That technology is not tracked yet, or the name was spelled differently."
      role="status"
    >
      <template #actions>
        <button
          v-for="a in alternatives"
          :key="a"
          type="button"
          class="text-accent min-h-11 hover:underline md:min-h-0"
          data-test="alternative"
          @click="navigateTo(trendPath(a))"
        >
          Did you mean {{ a }}?
        </button>
        <NuxtLink to="/trends" class="text-accent hover:underline">Browse all trends</NuxtLink>
      </template>
    </EmptyState>

    <EmptyState
      v-else-if="status === 'error'"
      title="Could not load this technology"
      :description="error?.message"
      role="alert"
    >
      <template #actions>
        <button
          type="button"
          class="text-accent min-h-11 hover:underline md:min-h-0"
          @click="retry"
        >
          Try again
        </button>
      </template>
    </EmptyState>

    <div v-else-if="data" class="lg:grid lg:grid-cols-[10rem_minmax(0,1fr)] lg:gap-12">
      <PageToc :items="toc" />

      <div class="max-w-4xl min-w-0">
        <TrendHeader :detail="data" :rank="rank" :rank-of="rankOf" />

        <div class="space-y-14">
          <DocSection id="score" title="Score" number="1">
            <ScoreBreakdown v-if="data.breakdown" :breakdown="data.breakdown" />
            <p v-else class="text-text-muted text-sm">
              No breakdown is available for this technology yet.
            </p>
          </DocSection>

          <DocSection id="history" title="History" number="2">
            <div class="mb-4">
              <SegmentedControl
                v-model="granularity"
                group-label="History granularity"
                :options="[
                  { value: 'daily', label: 'Daily' },
                  { value: 'weekly', label: 'Weekly' },
                  { value: 'monthly', label: 'Monthly' },
                ]"
              />
            </div>
            <SkeletonChart v-if="historyLoading && !history.length" height="280px" />
            <EmptyState
              v-else-if="historyFailed"
              :title="`Could not load the ${granularity} history`"
              role="alert"
            >
              <template #actions>
                <button
                  type="button"
                  class="text-accent min-h-11 hover:underline md:min-h-0"
                  data-test="history-retry"
                  @click="retryOther(safeName)"
                >
                  Try again
                </button>
              </template>
            </EmptyState>
            <figure v-else-if="history.length > 1">
              <div
                class="h-56 sm:h-72"
                :class="{ 'opacity-60': historyLoading }"
                :aria-busy="historyLoading"
              >
                <ClientOnly>
                  <LineChart
                    :labels="labels"
                    :values="values"
                    :title="`${data.trend.name} score history`"
                    unit="/ 100"
                    :y-min="0"
                    :y-max="100"
                  />
                  <template #fallback><SkeletonChart height="100%" /></template>
                </ClientOnly>
              </div>
              <figcaption class="text-text-muted mt-2 text-xs" data-test="caption">
                Figure 1. Emergence score of {{ data.trend.name }}, {{ granularity }}, {{ range }}.
              </figcaption>
              <details class="mt-4">
                <summary class="text-accent cursor-pointer text-sm hover:underline">
                  Show the values
                </summary>
                <div class="mt-3">
                  <DataTable
                    :columns="historyColumns"
                    :rows="historyRows"
                    row-key="key"
                    dense
                    aria-label="History values"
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

          <DocSection id="sources" title="Sources" number="3">
            <SourcesTable :sources="sourceNames" :posts="data.posts ?? []" />
          </DocSection>

          <DocSection id="posts" title="Top posts" number="4">
            <PostsTable :posts="data.posts ?? []" />
          </DocSection>

          <DocSection id="related" title="Related technologies" number="5">
            <RelatedTable :related="data.related ?? []" />
          </DocSection>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { DataTableColumn } from '~/components/DataTable.vue'
import { queryEnum, useQueryState } from '~/composables/useQueryState'
import { useTrendDetail } from '~/composables/useTrendDetail'
import { useTrendDetails } from '~/composables/useTrendDetails'
import { formatCount, formatDateUTC, formatScore } from '~/utils/formatTrend'
import { rankByScore } from '~/utils/trendsList'
import { didYouMean, historyLabels, historyRange } from '~/utils/techBrief'
import { trendPath } from '~/utils/trendPath'
import { trendSeoDescription } from '~/utils/trendSeo'

const route = useRoute()

const sanitizeParam = (param: string | string[] | undefined): string => {
  const raw = Array.isArray(param) ? (param[0] ?? '') : (param ?? '')
  return raw
    .replace(/<[^>]*>/g, '')
    .trim()
    .slice(0, 200)
}
const safeName = sanitizeParam(route.params.name)

const { data, status, error, retry } = useTrendDetail(safeName)
const { names: allNames } = useTechNames()
const alternatives = computed(() => didYouMean(safeName, allNames.value))

const toc = [
  { id: 'score', title: 'Score' },
  { id: 'history', title: 'History' },
  { id: 'sources', title: 'Sources' },
  { id: 'posts', title: 'Top posts' },
  { id: 'related', title: 'Related' },
]

// Rank is only known for technologies on the Trends page, so it is labelled that way.
const RANK_LIMIT = 30
const { data: top } = useApiRequest<{ trends: { name: string; score: number }[] }>(
  'trend-rank',
  '/api/trends',
  { params: { days: 7, limit: RANK_LIMIT } },
)
const rank = computed(() => {
  const list = top.value?.trends
  if (!list?.length || !data.value) return null
  return rankByScore(list as never)[data.value.trend.name] ?? null
})
const rankOf = computed(() => top.value?.trends?.length ?? null)

// Weekly history comes with the page data. Other granularities load on their own and only
// affect the chart.
const granularity = useQueryState(
  'view',
  queryEnum(['daily', 'weekly', 'monthly'] as const, 'weekly'),
)
const otherNames = computed(() => (granularity.value === 'weekly' || !data.value ? [] : [safeName]))
const {
  entries: other,
  pendingCount,
  retry: retryOther,
} = useTrendDetails(otherNames, {
  granularity: computed(() => granularity.value),
})
// Weekly history comes with the page. Daily and monthly never fall back to it, so the chart
// and its caption always describe the same data.
const history = computed(() =>
  granularity.value === 'weekly'
    ? (data.value?.history ?? [])
    : (other.value[safeName]?.data?.history ?? []),
)
const historyLoading = computed(() => granularity.value !== 'weekly' && pendingCount.value > 0)
const historyFailed = computed(
  () => granularity.value !== 'weekly' && other.value[safeName]?.status === 'error',
)

const labels = computed(() => historyLabels(history.value))
const values = computed(() => history.value.map((h) => Math.round(h.score)))
const range = computed(() => historyRange(history.value))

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

const sourceNames = computed(
  () => data.value?.breakdown?.sources ?? data.value?.trend.sources ?? [],
)

const notFound = computed(() => status.value === 'notFound')
const pageTitle = computed(() => `${data.value?.trend.name ?? safeName} — TrendByte`)
const description = computed(() =>
  data.value ? trendSeoDescription(data.value) : `Trend details for ${safeName}`,
)
useSeoMeta({
  title: pageTitle,
  description,
  ogTitle: pageTitle,
  ogDescription: description,
  ogType: 'website',
  twitterCard: 'summary',
  robots: computed(() => (notFound.value ? 'noindex' : undefined)),
})
useHead({
  link: [
    {
      rel: 'canonical',
      href: `https://trendbytedashboard.evrouin.com${trendPath(safeName)}`,
    },
  ],
})
</script>
