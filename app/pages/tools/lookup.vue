<template>
  <div>
    <div class="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div>
        <h1 class="text-3xl font-extrabold">Tech Lookup</h1>
        <p class="text-text-secondary mt-1">Instant insights on any technology.</p>
      </div>
      <div class="w-full md:w-64 md:shrink-0">
        <TechSearchInput
          v-model="query"
          :suggestions="suggestions"
          label="Search technologies"
          placeholder="Search technologies..."
          @select="lookup"
          @submit="lookup"
        />
      </div>
    </div>

    <LoadingRegion
      :loading="detailLoading"
      :error="notFound ? null : detailError"
      :empty="!detail"
      @retry="lookup(selectedName)"
    >
      <template #skeleton>
        <div class="glass-card border-accent/20 animate-pulse border p-8" aria-hidden="true">
          <div class="mb-6 flex items-center gap-4">
            <div class="bg-surface-hover h-12 w-12 rounded-lg" />
            <div class="flex-1">
              <div class="bg-surface-hover mb-2 h-6 w-40 rounded" />
              <div class="bg-surface-hover h-4 w-56 max-w-full rounded" />
            </div>
          </div>
          <div class="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            <div v-for="n in 4" :key="n" class="bg-surface-hover h-20 rounded-xl" />
          </div>
          <div class="bg-surface-hover h-12 w-full rounded" />
        </div>
      </template>

      <template #empty>
        <NotFoundState
          v-if="notFound"
          title="Technology not found"
          :message="`We have no data for '${selectedName}'. Try another name.`"
          back-to="/trends"
          back-label="Browse all trends"
        />
        <div v-else-if="!query" class="w-full">
          <div class="glass-card p-12 text-center">
            <svg
              class="text-text-muted mx-auto mb-4 h-12 w-12"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="1.5"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <p class="text-text-secondary">Search for any technology to see its trend data.</p>
          </div>
        </div>
        <div v-else class="glass-card text-text-secondary p-8 text-center text-sm">
          Pick a technology from the suggestions, or press Enter, to see its data.
        </div>
      </template>

      <div v-if="detail">
        <div class="glass-card border-accent/20 border p-8">
          <div class="mb-6 flex items-center gap-4">
            <TechIcon :name="detail.trend.name" size="lg" />
            <div>
              <h2 class="text-2xl font-extrabold">{{ detail.trend.name }}</h2>
              <div class="mt-1 flex flex-wrap gap-1.5">
                <TrendBadges
                  :sources="detail.trend.sources"
                  :growth-pct="detail.trend.growth_pct"
                  :lifecycle="lifecycle"
                />
              </div>
            </div>
          </div>

          <div class="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            <div class="glass-card p-4 text-center">
              <p class="text-accent text-2xl font-extrabold">
                {{ Math.round(detail.trend.score) }}
              </p>
              <p
                class="text-text-muted text-xs"
                title="Emergence score: how strongly a technology is emerging, from 0 to 100"
              >
                Emergence score (0-100)
              </p>
            </div>
            <div class="glass-card p-4 text-center">
              <p class="text-2xl font-extrabold">{{ detail.trend.mentions }}</p>
              <p class="text-text-muted text-xs">Mentions</p>
            </div>
            <div class="glass-card p-4 text-center">
              <p class="text-2xl font-extrabold">{{ detail.trend.sources.length }}</p>
              <p class="text-text-muted text-xs">Sources</p>
            </div>
            <div class="glass-card p-4 text-center">
              <p
                class="text-2xl font-extrabold"
                :class="detail.trend.growth_pct >= 0 ? 'text-success' : 'text-red'"
              >
                {{ detail.trend.growth_pct >= 0 ? '+' : ''
                }}{{ formatGrowth(detail.trend.growth_pct, 0) }}
              </p>
              <p class="text-text-muted text-xs">Growth</p>
            </div>
          </div>

          <div v-if="historyScores.length" class="mb-6 overflow-hidden">
            <p class="text-text-secondary mb-2 text-xs font-medium uppercase">Score Trend</p>
            <SparkLine :values="historyScores" :width="300" :height="50" />
          </div>

          <div class="text-text-secondary mb-6 flex flex-wrap gap-4 text-sm">
            <span v-if="lifecycle" class="flex items-center gap-1">
              Lifecycle:
              <span class="text-accent font-semibold capitalize">{{ lifecycle }}</span>
            </span>
            <span>Sources: {{ detail.trend.sources.join(', ') }}</span>
            <span v-if="detail.trend.growth_pct"
              >Growth: {{ detail.trend.growth_pct >= 0 ? '+' : ''
              }}{{ formatGrowth(detail.trend.growth_pct) }}</span
            >
          </div>

          <NuxtLink
            :to="trendPath(detail.trend.name)"
            class="text-accent inline-block text-sm font-medium hover:underline"
          >
            View full details →
          </NuxtLink>
        </div>
      </div>
    </LoadingRegion>
  </div>
</template>

<script setup lang="ts">
import type { TrendDetail } from '~/types'
import type { ApiError } from '~/utils/apiError'
import { formatGrowth } from '~/utils/formatGrowth'

useHead({ title: 'Tech Lookup — TrendByte' })

const config = useRuntimeConfig()
const baseUrl = config.public.apiUrl
const { hooks } = useApiSlow()

const { names: allNames } = useTechNames()

const query = ref('')
const selectedName = ref('')
const detail = ref<TrendDetail | null>(null)
const detailLoading = ref(false)
const detailError = ref<ApiError | null>(null)
let requestId = 0

const notFound = computed(() => detailError.value?.kind === 'not-found')

const suggestions = computed(() => {
  if (!query.value) return []
  const q = query.value.toLowerCase()
  return allNames.value.filter((n) => n.toLowerCase().includes(q)).slice(0, 10)
})

const lifecycle = computed(() => {
  if (!detail.value) return ''
  const g = detail.value.trend?.growth_pct || 0
  if (g > 10) return 'rising'
  if (g < -10) return 'declining'
  return 'stable'
})

const historyScores = computed(() => detail.value?.history?.map((h) => h.score) || [])

// A new query makes the previous result stale, so clear it instead of leaving it on screen.
watch(query, (q) => {
  if (q === selectedName.value) return
  requestId++
  detail.value = null
  detailError.value = null
  detailLoading.value = false
})

const lookup = async (name: string) => {
  if (!name) return
  const id = ++requestId
  query.value = name
  selectedName.value = name
  detail.value = null
  detailError.value = null
  detailLoading.value = true
  try {
    const data = await apiRequest<TrendDetail>(`${baseUrl}/api/trends/${toSlug(name)}`, {
      ...hooks,
    })
    if (id === requestId) detail.value = data
  } catch (err) {
    if (id === requestId) detailError.value = normalizeApiError(err)
  } finally {
    if (id === requestId) detailLoading.value = false
  }
}
</script>
