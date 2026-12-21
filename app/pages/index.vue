<template>
  <div>
    <section class="mb-8">
      <h1 class="text-3xl font-extrabold">Dashboard</h1>
      <p class="text-text-secondary mt-1">
        Tech trend intelligence overview
        <ClientOnly>
          <span v-if="stats?.last_run" class="text-text-muted ml-2 text-xs">
            · Updated {{ formatRelative(stats.last_run) }}
          </span>
        </ClientOnly>
      </p>
    </section>

    <!-- Daily Signal Drop -->
    <section class="mb-10">
      <h2 class="mb-4 text-xl font-bold">Daily Signal Drop</h2>
      <LoadingRegion
        :loading="dailyLoading"
        :refreshing="dailyRefreshing"
        :error="dailyError"
        :empty="!dailyRaw"
        empty-message="No daily signal yet. Check back soon."
        @retry="retryDaily"
      >
        <template #skeleton>
          <div class="glass-card border-accent/30 animate-pulse border p-8" aria-hidden="true">
            <div class="bg-surface-hover mb-3 h-4 w-32 rounded" />
            <div class="bg-surface-hover mb-4 h-8 w-3/4 rounded" />
            <div class="bg-surface-hover mb-4 h-10 w-24 rounded" />
            <div class="bg-surface-hover h-4 w-2/3 rounded" />
          </div>
        </template>
        <NuxtLink
          :to="trendPath(daily.trend_name)"
          class="glass-card border-accent/30 hover:border-accent/50 relative block overflow-hidden border p-8 transition"
        >
          <p class="text-text-secondary mb-2 text-sm font-medium tracking-wide uppercase">
            Today's Signal
          </p>
          <h3 class="text-2xl font-extrabold md:text-3xl">{{ daily.headline }}</h3>
          <div class="mt-4 flex items-baseline gap-3">
            <span class="text-accent text-4xl font-extrabold">{{ daily.stat?.value }}</span>
            <span class="text-text-secondary text-sm">{{ daily.stat?.label }}</span>
            <span
              v-if="daily.stat?.delta"
              class="bg-success/20 text-success rounded-full px-2 py-0.5 text-xs font-semibold"
            >
              Score {{ Number(daily.stat.delta).toLocaleString() }}
            </span>
          </div>
          <p class="text-text-muted mt-4 text-xs md:text-sm">{{ daily.takeaway }}</p>
          <span
            v-if="daily.source_badge"
            class="bg-surface-hover text-text-secondary mt-4 inline-block rounded-full px-3 py-1 text-xs md:absolute md:right-4 md:bottom-4 md:mt-0"
          >
            {{ daily.source_badge }}
          </span>
        </NuxtLink>
      </LoadingRegion>
    </section>

    <!-- Weekly Recap -->
    <section class="mb-10">
      <h2 class="mb-4 text-xl font-bold">Weekly Recap</h2>
      <LoadingRegion
        :loading="weeklyLoading"
        :refreshing="weeklyRefreshing"
        :error="weeklyError"
        :empty="!weeklyRaw"
        empty-message="No weekly recap yet."
        @retry="retryWeekly"
      >
        <template #skeleton>
          <div class="grid grid-cols-1 gap-4 min-[375px]:grid-cols-2 md:grid-cols-4">
            <SkeletonCard v-for="n in 4" :key="n" />
          </div>
        </template>
        <div class="grid grid-cols-1 gap-4 min-[375px]:grid-cols-2 md:grid-cols-4">
          <NuxtLink
            :to="trendPath(weekly.most_discussed?.name || '')"
            class="glass-card tooltip hover:border-accent/30 min-w-0 cursor-pointer p-4 transition"
            data-tooltip="Most mentioned tech this week"
          >
            <p class="text-text-secondary text-xs font-medium">Most Discussed</p>
            <p class="mt-1 flex items-center gap-1.5 truncate text-lg font-bold">
              <TechIcon :name="weekly.most_discussed?.name || ''" size="sm" />
              {{ weekly.most_discussed?.name }}
            </p>
            <p class="text-text-muted text-xs">{{ weekly.most_discussed?.mentions }} mentions</p>
          </NuxtLink>
          <NuxtLink
            :to="trendPath(weekly.rising_tool?.name || '')"
            class="glass-card tooltip hover:border-accent/30 min-w-0 cursor-pointer p-4 transition"
            data-tooltip="Emerging tech with fastest growth"
          >
            <p class="text-text-secondary text-xs font-medium">Rising Tool</p>
            <p class="mt-1 flex items-center gap-1.5 truncate text-lg font-bold">
              <TechIcon :name="weekly.rising_tool?.name || ''" size="sm" />
              {{ weekly.rising_tool?.name }}
            </p>
            <p class="text-success text-xs">{{ signedGrowth(weekly.rising_tool?.growth_pct) }}</p>
          </NuxtLink>
          <NuxtLink
            :to="trendPath(weekly.community_vibe?.top_positive || '')"
            class="glass-card tooltip hover:border-accent/30 min-w-0 cursor-pointer p-4 transition"
            data-tooltip="Overall community sentiment this week"
          >
            <p class="text-text-secondary text-xs font-medium">Community Vibe</p>
            <div class="mt-1 flex items-center gap-1.5">
              <TechIcon :name="weekly.community_vibe?.top_positive || ''" size="sm" />
              <span class="truncate text-sm font-bold">{{
                weekly.community_vibe?.top_positive
              }}</span>
            </div>
            <div
              class="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gradient-to-r from-red-500 via-yellow-400 to-green-500"
            >
              <div
                class="h-full w-1.5 rounded-full bg-white shadow"
                :style="{
                  marginLeft: `${(((weekly.community_vibe?.average_sentiment || 0) + 1) / 2) * 100}%`,
                }"
              />
            </div>
            <p class="text-text-muted mt-1 text-[10px]">
              {{ formatVibe(weekly.community_vibe?.average_sentiment) }}
            </p>
          </NuxtLink>
          <NuxtLink
            v-if="weekly.faded?.name"
            :to="trendPath(weekly.faded.name)"
            class="glass-card tooltip hover:border-accent/30 min-w-0 cursor-pointer p-4 transition"
            data-tooltip="Tech losing momentum this week"
          >
            <p class="text-text-secondary text-xs font-medium">Faded</p>
            <p class="mt-1 flex items-center gap-1.5 truncate text-lg font-bold">
              <TechIcon :name="weekly.faded.name" size="sm" /> {{ weekly.faded.name }}
            </p>
            <p class="text-red text-xs">{{ formatGrowth(weekly.faded.growth_pct) }}</p>
          </NuxtLink>
          <div
            v-else
            class="glass-card tooltip min-w-0 p-4"
            data-tooltip="Tech losing momentum this week"
          >
            <p class="text-text-secondary text-xs font-medium">Faded</p>
            <p class="text-text-muted mt-1 text-sm">None this week</p>
          </div>
        </div>
      </LoadingRegion>
    </section>

    <!-- Monthly Pulse -->
    <section class="mb-10">
      <h2 class="mb-4 text-xl font-bold">Monthly Pulse</h2>
      <LoadingRegion
        :loading="monthlyLoading"
        :refreshing="monthlyRefreshing"
        :error="monthlyError"
        :empty="!monthly?.big_mover?.name"
        empty-message="No monthly pulse yet."
        @retry="retryMonthly"
      >
        <template #skeleton>
          <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
            <SkeletonCard v-for="n in 3" :key="n" padding="p-5" />
          </div>
        </template>
        <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
          <NuxtLink
            :to="trendPath(monthly.big_mover.name)"
            class="glass-card hover:border-accent/30 p-5 transition"
          >
            <p class="text-text-secondary text-xs font-medium">Big Mover</p>
            <p class="mt-1 flex items-center gap-1.5 text-lg font-bold">
              <TechIcon :name="monthly.big_mover.name" size="sm" />
              {{ monthly.big_mover.name }}
            </p>
            <p class="text-success text-xs">+{{ monthly.big_mover.rank_change }} ranks</p>
          </NuxtLink>
          <div class="glass-card p-5">
            <p class="text-text-secondary text-xs font-medium">Sustained Hype</p>
            <div class="mt-1 flex flex-wrap gap-1.5">
              <NuxtLink
                v-for="t in (monthly.sustained_hype || []).slice(0, 4)"
                :key="t.name"
                :to="trendPath(t.name)"
                class="border-border hover:border-accent flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition"
              >
                <TechIcon :name="t.name" size="sm" /> {{ t.name }}
              </NuxtLink>
            </div>
          </div>
          <NuxtLink
            v-if="monthly.under_radar?.name"
            :to="trendPath(monthly.under_radar.name)"
            class="glass-card hover:border-accent/30 p-5 transition"
          >
            <p class="text-text-secondary text-xs font-medium">Under the Radar</p>
            <p class="mt-1 flex items-center gap-1.5 text-lg font-bold">
              <TechIcon :name="monthly.under_radar.name" size="sm" />
              {{ monthly.under_radar.name }}
            </p>
          </NuxtLink>
          <div v-else class="glass-card p-5">
            <p class="text-text-secondary text-xs font-medium">Under the Radar</p>
            <p class="text-text-muted mt-1 text-sm">None detected</p>
          </div>
        </div>
      </LoadingRegion>
    </section>

    <!-- Stats row -->
    <section class="mb-10">
      <LoadingRegion
        :loading="statsLoading"
        :refreshing="statsRefreshing"
        :error="statsError"
        :empty="!stats"
        empty-message="No stats available yet."
        @retry="retryCore"
      >
        <template #skeleton>
          <div class="grid grid-cols-1 gap-4 min-[375px]:grid-cols-2 md:grid-cols-4">
            <Skeleton v-for="n in 4" :key="n" h="h-24" />
          </div>
        </template>
        <div class="grid grid-cols-1 gap-4 min-[375px]:grid-cols-2 md:grid-cols-4">
          <NuxtLink
            to="/news"
            class="glass-card tooltip hover:bg-surface-hover p-6 transition"
            data-tooltip="Total collected data points"
          >
            <p class="text-3xl font-extrabold">
              <AnimatedCounter :value="stats?.total_mentions ?? 0" />
            </p>
            <p class="text-text-secondary mt-1 text-sm">Mentions</p>
          </NuxtLink>
          <NuxtLink
            to="/trends"
            class="glass-card tooltip hover:bg-surface-hover p-6 transition"
            data-tooltip="Unique technologies tracked"
          >
            <p class="text-3xl font-extrabold">
              <AnimatedCounter :value="stats?.total_trends ?? 0" />
            </p>
            <p class="text-text-secondary mt-1 text-sm">Trends</p>
          </NuxtLink>
          <NuxtLink
            to="/predictions"
            class="glass-card tooltip hover:bg-surface-hover p-6 transition"
            data-tooltip="ML rising star predictions"
          >
            <p class="text-3xl font-extrabold">
              <AnimatedCounter :value="stats?.total_predictions ?? 0" />
            </p>
            <p class="text-text-secondary mt-1 text-sm">Predictions</p>
          </NuxtLink>
          <NuxtLink
            to="/news"
            class="glass-card tooltip hover:bg-surface-hover p-6 transition"
            data-tooltip="Total collected data points"
          >
            <p class="text-3xl font-extrabold">
              <AnimatedCounter :value="stats?.active_sources?.length ?? 0" />
            </p>
            <p class="text-text-secondary mt-1 text-sm">Sources</p>
          </NuxtLink>
        </div>
      </LoadingRegion>
    </section>

    <!-- Trend Scores Chart -->
    <section class="mb-10">
      <h2 class="mb-4 text-xl font-bold" title="Emergence score (0-100)">Trend Scores</h2>
      <LoadingRegion
        :loading="trendsLoading"
        :refreshing="trendsRefreshing"
        :empty="!trendsList.length"
        @retry="retryCore"
      >
        <template #skeleton><SkeletonChart height="300px" /></template>
        <template #empty>
          <div v-if="!trendsError" class="glass-card text-text-muted p-8 text-center text-sm">
            No trend scores yet.
          </div>
        </template>
        <ClientOnly>
          <div class="glass-card p-6" style="height: 300px">
            <BarChart
              :labels="trendsList.map((t) => t.name)"
              :values="trendsList.map((t) => Math.round(t.score))"
            />
          </div>
          <template #fallback><SkeletonChart height="300px" /></template>
        </ClientOnly>
      </LoadingRegion>
    </section>

    <!-- Top Trends table -->
    <section class="mb-10">
      <h2 class="mb-4 text-xl font-bold">Top Trends</h2>
      <LoadingRegion
        :loading="trendsLoading"
        :refreshing="trendsRefreshing"
        :error="trendsError"
        :empty="!trendsList.length"
        empty-message="No trends yet."
        @retry="retryCore"
      >
        <template #skeleton><SkeletonTable :rows="5" :cols="5" /></template>
        <div class="glass-card overflow-hidden">
          <table class="hidden w-full text-left text-sm md:table">
            <thead class="border-border text-text-secondary border-b">
              <tr>
                <th class="px-5 py-3"></th>
                <th class="px-5 py-3 font-semibold">Name</th>
                <th class="px-5 py-3 font-semibold">Mentions</th>
                <th
                  class="px-5 py-3 font-semibold"
                  title="Emergence score: how strongly a technology is emerging, from 0 to 100"
                >
                  Emergence score (0-100)
                </th>
                <th class="px-5 py-3 font-semibold">Growth</th>
                <th class="px-5 py-3 font-semibold">Sources</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(trend, i) in trendsList.slice(0, 5)"
                :key="trend.name"
                class="border-border-subtle hover:bg-surface-hover border-b transition last:border-0"
              >
                <td class="px-5 py-3">
                  <span
                    class="inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold"
                    :class="
                      i === 0
                        ? 'bg-yellow-500/20 text-yellow-500'
                        : i === 1
                          ? 'bg-gray-300/20 text-gray-300'
                          : i === 2
                            ? 'bg-orange-400/20 text-orange-400'
                            : 'bg-surface-hover text-text-muted'
                    "
                    >{{ i + 1 }}</span
                  >
                </td>
                <td class="px-5 py-3 font-bold">
                  <NuxtLink :to="trendPath(trend.name)" class="text-accent hover:underline">
                    <TechIcon :name="trend.name" size="sm" /> {{ trend.name }}
                  </NuxtLink>
                </td>
                <td class="px-5 py-3">{{ Math.round(trend.mentions) }}</td>
                <td class="px-5 py-3">{{ Math.round(trend.score) }}</td>
                <td class="px-5 py-3">
                  <span
                    class="rounded-full px-2 py-0.5 text-xs font-semibold"
                    :class="
                      trend.growth_pct >= 0
                        ? 'bg-success/20 text-success'
                        : 'bg-warning/20 text-warning'
                    "
                  >
                    {{ trend.growth_pct >= 0 ? '+' : '' }}{{ formatGrowth(trend.growth_pct) }}
                  </span>
                </td>
                <td class="text-text-secondary px-5 py-3">{{ trend.sources.join(', ') }}</td>
              </tr>
            </tbody>
          </table>

          <div class="grid gap-3 p-4 md:hidden">
            <NuxtLink
              v-for="(trend, i) in trendsList.slice(0, 5)"
              :key="trend.name"
              :to="trendPath(trend.name)"
              class="glass-card flex items-center justify-between p-4"
            >
              <div class="flex items-center gap-3">
                <span
                  class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  :class="
                    i === 0
                      ? 'bg-yellow-500/20 text-yellow-500'
                      : i === 1
                        ? 'bg-gray-300/20 text-gray-300'
                        : i === 2
                          ? 'bg-orange-400/20 text-orange-400'
                          : 'bg-surface-hover text-text-muted'
                  "
                  >{{ i + 1 }}</span
                >
                <div>
                  <p class="text-accent flex items-center gap-1.5 font-bold">
                    <TechIcon :name="trend.name" size="sm" /> {{ trend.name }}
                  </p>
                  <p class="text-text-secondary text-xs">
                    {{ trend.mentions }} mentions · {{ trend.sources.join(', ') }}
                  </p>
                </div>
              </div>
              <div class="text-right">
                <p class="font-semibold" title="Emergence score (0-100)">
                  {{ Math.round(trend.score) }}
                </p>
                <span
                  class="rounded-full px-2 py-0.5 text-xs font-semibold"
                  :class="
                    trend.growth_pct >= 0
                      ? 'bg-success/20 text-success'
                      : 'bg-warning/20 text-warning'
                  "
                >
                  {{ trend.growth_pct >= 0 ? '+' : '' }}{{ formatGrowth(trend.growth_pct) }}
                </span>
              </div>
            </NuxtLink>
          </div>

          <div class="border-border border-t px-5 py-3 text-center">
            <NuxtLink to="/trends" class="text-accent text-sm font-medium hover:underline">
              See all trends →
            </NuxtLink>
          </div>
        </div>
      </LoadingRegion>
    </section>

    <!-- Rising Stars -->
    <section>
      <h2 class="mb-1 text-xl font-bold">Rising Stars</h2>
      <p v-if="risingAsOf" class="text-text-muted mb-4 text-xs">
        Predictions from {{ risingAsOf }}
      </p>
      <div v-else class="mb-4" />
      <LoadingRegion
        :loading="risingLoading"
        :refreshing="risingRefreshing"
        :error="risingError"
        :empty="!risingStars.length"
        empty-message="No rising stars detected yet."
        @retry="retryRising"
      >
        <template #skeleton><SkeletonTable :rows="5" :cols="3" /></template>
        <div class="glass-card overflow-hidden">
          <PredictionCard
            v-for="r in risingStars"
            :key="`${r.prediction.name}-${r.prediction.predicted_at}`"
            :prediction="r.prediction"
            :strength="r.strength"
            :base-rate="risingMeta.base_rate"
            variant="row"
          />
          <div class="border-border border-t px-5 py-3 text-center">
            <NuxtLink to="/predictions" class="text-accent text-sm font-medium hover:underline">
              See all predictions →
            </NuxtLink>
          </div>
        </div>
      </LoadingRegion>
    </section>
  </div>
</template>

<script setup lang="ts">
import { formatGrowth } from '~/utils/formatGrowth'
import { withStrength, formatAsOf } from '~/utils/predictionStrength'
import { useTrendsStore, trendsKeys } from '~/stores/trends'

useHead({ title: 'Dashboard — TrendByte' })

const REFRESH_INTERVAL = 5 * 60 * 1000

const signedGrowth = (val: number | undefined) =>
  val && val > 0 ? `+${formatGrowth(val)}` : formatGrowth(val)

const formatVibe = (val: number | undefined) => {
  if (!val) return 'Neutral'
  if (val > 0.2) return 'Positive'
  if (val < -0.2) return 'Negative'
  return 'Neutral'
}

const formatRelative = (date: string) => {
  const diff = Date.now() - new Date(date).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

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
const risingStars = computed(() => withStrength(risingList.value))
const risingMeta = computed(() => store.getPredictionsMeta(RISING_LIMIT))
const risingAsOf = computed(() => formatAsOf(risingMeta.value.as_of))
const risingError = computed(() => store.errorFor(risingKey))
const risingLoading = computed(() => !risingList.value.length && !risingError.value)
const risingRefreshing = computed(() => risingList.value.length > 0 && store.isLoading(risingKey))
const retryRising = () => store.fetchPredictions(RISING_LIMIT, true)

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
