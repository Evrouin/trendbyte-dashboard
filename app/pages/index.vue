<template>
  <div>
    <PageHeader
      title="Overview"
      lead="What is emerging this week, how sure we are, and where the data comes from."
    >
      <template v-if="dataThrough" #meta>{{ dataThrough }}</template>
    </PageHeader>

    <LoadingRegion
      :loading="statsLoading"
      :refreshing="statsRefreshing"
      :error="statsError"
      :empty="!stats"
      empty-message="No stats available yet."
      @retry="retryCore"
    >
      <template #skeleton><Skeleton h="h-16" /></template>
      <StatStrip class="mb-12" data-test="facts">
        <Stat
          label="Mentions collected"
          :value="formatCount(stats?.total_mentions)"
          caption="All time"
        />
        <Stat label="Technologies tracked" :value="formatCount(stats?.total_trends)" />
        <Stat label="Predictions made" :value="formatCount(stats?.total_predictions)" />
        <Stat label="Data sources" :value="formatCount(stats?.active_sources?.length)" />
      </StatStrip>
    </LoadingRegion>

    <div class="space-y-14">
      <DocSection id="today" title="Today">
        <LoadingRegion
          :loading="dailyLoading"
          :refreshing="dailyRefreshing"
          :error="dailyError"
          :empty="!dailyRaw?.headline"
          empty-message="No signal for today yet."
          @retry="retryDaily"
        >
          <template #skeleton><SkeletonCard :lines="3" padding="p-5" /></template>
          <div class="doc-callout" data-test="today">
            <p class="text-text text-lg font-semibold">
              <NuxtLink
                v-if="daily.trend_name"
                :to="trendPath(daily.trend_name)"
                class="hover:text-accent hover:underline"
              >
                {{ daily.headline }}
              </NuxtLink>
              <template v-else>{{ daily.headline }}</template>
            </p>
            <p v-if="daily.stat?.value" class="text-text mt-2 tabular-nums">
              <span class="text-2xl font-semibold">{{ daily.stat.value }}</span>
              <span class="text-text-secondary ml-2 text-sm">{{ daily.stat.label }}</span>
            </p>
            <p v-if="daily.takeaway" class="text-text-secondary mt-2 max-w-prose text-sm">
              {{ daily.takeaway }}
            </p>
            <p v-if="daily.source_badge" class="text-text-muted mt-2 text-xs">
              Source: {{ daily.source_badge }}
            </p>
          </div>
        </LoadingRegion>
      </DocSection>

      <DocSection id="top" title="Top trends this week">
        <template #actions>
          <NuxtLink to="/trends" class="text-accent hover:underline">See all trends</NuxtLink>
        </template>
        <LoadingRegion
          :loading="trendsLoading"
          :refreshing="trendsRefreshing"
          :error="trendsError"
          :empty="!topRows.length"
          empty-message="No trends yet."
          @retry="retryCore"
        >
          <template #skeleton><SkeletonTable :rows="5" :cols="5" /></template>
          <DataTable
            :columns="topColumns"
            :rows="topRows"
            row-key="name"
            caption="Emergence score is 0 to 100. Growth is week over week, capped at ±999%."
            aria-label="Top trends this week"
          >
            <template #cell-name="{ row }">
              <span class="inline-flex items-center gap-2">
                <TechIcon :name="row.name as string" size="sm" />
                <NuxtLink
                  :to="trendPath(row.name as string)"
                  class="text-text hover:text-accent font-medium hover:underline"
                >
                  {{ row.name }}
                </NuxtLink>
              </span>
            </template>
            <template #cell-score="{ row }">
              <span class="inline-flex items-center justify-end gap-3">
                <span
                  class="bg-surface-hover hidden h-1.5 w-16 overflow-hidden rounded-sm sm:inline-block"
                  aria-hidden="true"
                >
                  <span
                    class="bg-accent-dim block h-full"
                    :style="{ width: `${Math.min(100, Math.max(0, row.score as number))}%` }"
                  />
                </span>
                <span>{{ formatScore(row.score as number) }}</span>
              </span>
            </template>
            <template #cell-growth_pct="{ row }"
              ><Delta :value="row.growth_pct as number"
            /></template>
            <template #cell-mentions="{ row }">{{
              formatMentions(row.mentions as number)
            }}</template>
            <template #cell-sources="{ row }">
              <span class="text-text-secondary">{{ (row.sources as string[]).join(', ') }}</span>
            </template>
          </DataTable>
        </LoadingRegion>
      </DocSection>

      <DocSection id="rising" title="Rising stars">
        <template #actions>
          <NuxtLink to="/predictions" class="text-accent hover:underline"
            >See all predictions</NuxtLink
          >
        </template>
        <p v-if="evidence" class="text-text-secondary mb-4 text-sm" data-test="evidence">
          Track record of <span class="font-mono text-xs">{{ evidence.model }}</span
          >: {{ evidence.text }}.
          <NuxtLink to="/track-record" class="text-accent hover:underline"
            >Full track record</NuxtLink
          >
          <template v-if="evidence.small">
            Small sample: treat these figures as provisional.</template
          >
        </p>
        <LoadingRegion
          :loading="risingLoading"
          :refreshing="risingRefreshing"
          :error="risingError"
          :empty="!risingList.length"
          empty-message="No rising stars detected yet."
          @retry="retryRising"
        >
          <template #skeleton><SkeletonTable :rows="5" :cols="3" /></template>
          <PredictionsTable :predictions="risingList" :base-rate="risingMeta.base_rate" compact />
          <p v-if="risingAsOf" class="text-text-muted mt-2 text-xs">
            Predictions from {{ risingAsOf }} UTC
          </p>
        </LoadingRegion>
      </DocSection>

      <DocSection id="highlights" title="This week and this month">
        <div class="grid gap-x-12 gap-y-10 md:grid-cols-2">
          <section aria-labelledby="week-h">
            <h3 id="week-h" class="text-text mb-2 text-base font-semibold">This week</h3>
            <LoadingRegion
              :loading="weeklyLoading"
              :refreshing="weeklyRefreshing"
              :error="weeklyError"
              :empty="!weeklyRows.length"
              empty-message="No weekly recap yet."
              @retry="retryWeekly"
            >
              <template #skeleton><SkeletonList :rows="4" /></template>
              <dl class="text-sm" data-test="weekly">
                <div
                  v-for="r in weeklyRows"
                  :key="r.key"
                  class="border-border-subtle flex flex-col gap-0.5 border-b py-2 first:border-t sm:flex-row sm:gap-6"
                >
                  <dt class="text-text-secondary sm:w-40 sm:shrink-0">{{ r.label }}</dt>
                  <dd class="m-0">
                    <span v-if="r.detail && r.name" class="text-text-secondary"
                      >{{ r.detail }}
                    </span>
                    <NuxtLink
                      v-if="r.name"
                      :to="trendPath(r.name)"
                      class="text-text hover:text-accent font-medium hover:underline"
                    >
                      {{ r.name }}
                    </NuxtLink>
                    <span v-if="r.detail && !r.name" class="text-text">{{ r.detail }}</span>
                  </dd>
                </div>
              </dl>
            </LoadingRegion>
          </section>

          <section aria-labelledby="month-h">
            <h3 id="month-h" class="text-text mb-2 text-base font-semibold">This month</h3>
            <LoadingRegion
              :loading="monthlyLoading"
              :refreshing="monthlyRefreshing"
              :error="monthlyError"
              :empty="!monthlyRows.length && !hype.length"
              empty-message="No monthly pulse yet."
              @retry="retryMonthly"
            >
              <template #skeleton><SkeletonList :rows="3" /></template>
              <dl class="text-sm" data-test="monthly">
                <div
                  v-for="r in monthlyRows"
                  :key="r.key"
                  class="border-border-subtle flex flex-col gap-0.5 border-b py-2 first:border-t sm:flex-row sm:gap-6"
                >
                  <dt class="text-text-secondary sm:w-40 sm:shrink-0">{{ r.label }}</dt>
                  <dd class="m-0">
                    <NuxtLink
                      :to="trendPath(r.name as string)"
                      class="text-text hover:text-accent font-medium hover:underline"
                    >
                      {{ r.name }}
                    </NuxtLink>
                    <span v-if="r.detail" class="text-text-secondary"> {{ r.detail }}</span>
                  </dd>
                </div>
                <div
                  v-if="hype.length"
                  class="border-border-subtle flex flex-col gap-0.5 border-b py-2 first:border-t sm:flex-row sm:gap-6"
                >
                  <dt class="text-text-secondary sm:w-40 sm:shrink-0">Sustained interest</dt>
                  <dd class="m-0">
                    <template v-for="(n, i) in hype" :key="n">
                      <NuxtLink
                        :to="trendPath(n)"
                        class="text-text hover:text-accent hover:underline"
                      >
                        {{ n }}
                      </NuxtLink>
                      <span v-if="i < hype.length - 1">, </span>
                    </template>
                  </dd>
                </div>
              </dl>
            </LoadingRegion>
          </section>
        </div>
      </DocSection>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { DataTableColumn } from '~/components/DataTable.vue'
import type { TrackRecordResponse } from '~/types'
import { formatCount, formatDateUTC, formatScore } from '~/utils/formatTrend'
import { formatMentions } from '~/utils/overviewFormat'
import { monthlyHighlights, sustainedHype, weeklyHighlights } from '~/utils/overviewHighlights'
import { evidenceFor } from '~/utils/predictionsTable'
import { formatAsOf } from '~/utils/predictionStrength'
import { trendPath } from '~/utils/trendPath'
import { useTrendsStore, trendsKeys } from '~/stores/trends'

useHead({ title: 'Overview — TrendByte' })

const REFRESH_INTERVAL = 5 * 60 * 1000

const store = useTrendsStore()
const { show: showToast, error: showError } = useToast()

type Content = Record<string, any>

const {
  data: dailyRaw,
  loading: dailyLoading,
  refreshing: dailyRefreshing,
  error: dailyError,
  retry: retryDaily,
} = useApiRequest<Content>('home-daily', '/api/content/daily')
const {
  data: weeklyRaw,
  loading: weeklyLoading,
  refreshing: weeklyRefreshing,
  error: weeklyError,
  retry: retryWeekly,
} = useApiRequest<Content>('home-weekly', '/api/content/weekly')
const {
  data: monthlyRaw,
  loading: monthlyLoading,
  refreshing: monthlyRefreshing,
  error: monthlyError,
  retry: retryMonthly,
} = useApiRequest<Content>('home-monthly', '/api/content/monthly')

const daily = computed(() => dailyRaw.value ?? ({} as Content))
const weekly = computed(() => weeklyRaw.value ?? ({} as Content))
const monthly = computed(() => monthlyRaw.value ?? ({} as Content))

const RISING_LIMIT = 5
const risingKey = trendsKeys.predictions(RISING_LIMIT)
const risingList = computed(() => store.getPredictions(RISING_LIMIT))
const risingMeta = computed(() => store.getPredictionsMeta(RISING_LIMIT))
const risingAsOf = computed(() => formatAsOf(risingMeta.value.as_of))
const risingError = computed(() => store.errorFor(risingKey))
const risingLoading = computed(() => !risingList.value.length && !risingError.value)
const risingRefreshing = computed(() => risingList.value.length > 0 && store.isLoading(risingKey))
const retryRising = () => store.fetchPredictions(RISING_LIMIT, true)

const { data: record } = useApiRequest<TrackRecordResponse>('track-record', '/api/track-record', {
  params: { days: 90 },
})
const evidence = computed(() =>
  evidenceFor(record.value, risingList.value[0]?.model_version ?? null),
)

const weeklyRows = computed(() => weeklyHighlights(weekly.value))
const monthlyRows = computed(() => monthlyHighlights(monthly.value))
const hype = computed(() => sustainedHype(monthly.value))

const topRows = computed(() => trendsList.value.map((t) => ({ ...t })) as Record<string, unknown>[])
const topColumns: DataTableColumn[] = [
  { key: 'name', label: 'Technology' },
  { key: 'score', label: 'Score (0-100)', numeric: true },
  { key: 'growth_pct', label: 'Growth', numeric: true },
  { key: 'mentions', label: 'Mentions', numeric: true, hideBelow: 'sm' },
  { key: 'sources', label: 'Sources', hideBelow: 'md' },
]

const dataThrough = computed(() => {
  const s = stats.value
  if (!s) return ''
  const parts = []
  if (s.last_run) parts.push(`Data through ${formatDateUTC(s.last_run)} UTC`)
  parts.push(`${formatCount(s.total_trends)} technologies`)
  parts.push(`${formatCount(s.active_sources?.length)} sources`)
  return parts.join(' · ')
})

// Store-backed data. Loaded on the client after mount so a cold API never blocks rendering.
const stats = computed(() => store.stats)
const trendsList = computed(() => store.getTrends(7, 10))
const statsKey = trendsKeys.stats()
const trendsKey = trendsKeys.trends(7, 10)

const statsError = computed(() => store.errorFor(statsKey))
const trendsError = computed(() => store.errorFor(trendsKey))
const statsLoading = computed(() => !stats.value && !statsError.value)
const trendsLoading = computed(() => !trendsList.value.length && !trendsError.value)
const statsRefreshing = computed(() => !!stats.value && store.isLoading(statsKey))
const trendsRefreshing = computed(() => trendsList.value.length > 0 && store.isLoading(trendsKey))

const loadCore = (force = false) =>
  Promise.all([
    store.fetchStats(force),
    store.fetchTrends(7, 10, force),
    store.fetchPredictions(RISING_LIMIT, force),
  ])

const retryCore = async () => {
  await loadCore(true)
  if (statsError.value || trendsError.value) showError('Could not refresh data. Try again.')
  else showToast('Data refreshed')
}

onMounted(() => {
  loadCore()
  store.fetchPredictions(RISING_LIMIT)

  // Silent background refresh. Skipped while the tab is hidden.
  const interval = setInterval(() => {
    if (document.visibilityState === 'visible') loadCore(true)
  }, REFRESH_INTERVAL)
  onBeforeUnmount(() => clearInterval(interval))
})
</script>
