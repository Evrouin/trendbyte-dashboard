<template>
  <div>
    <h1 class="mb-2 text-3xl font-extrabold">Compare Trends</h1>
    <p class="text-text-secondary mb-6">Select trends to compare their score history.</p>

    <LoadingRegion
      :loading="namesLoading"
      :error="namesError"
      :empty="!availableTrends.length"
      empty-message="No trends available to compare yet."
      @retry="retryNames"
    >
      <template #skeleton>
        <div class="mb-6 flex flex-wrap gap-2" aria-hidden="true">
          <div
            v-for="n in 12"
            :key="n"
            class="bg-surface-hover h-7 animate-pulse rounded-lg"
            :class="n % 3 === 0 ? 'w-24' : n % 2 === 0 ? 'w-20' : 'w-16'"
          />
        </div>
      </template>

      <div class="mb-6 flex max-w-full flex-wrap gap-2 overflow-hidden">
        <button
          v-for="name in availableTrends"
          :key="name"
          class="rounded-lg border px-3 py-1.5 text-xs font-medium transition"
          :class="[
            selected.includes(name)
              ? 'tooltip border-accent bg-accent/20 text-accent'
              : 'border-border text-text-secondary hover:border-accent hover:text-accent',
          ]"
          :aria-pressed="selected.includes(name)"
          :data-tooltip="selected.includes(name) ? 'Click to remove' : undefined"
          @click="toggle(name)"
        >
          <TechIcon :name="name" size="sm" /> {{ name }}
        </button>
      </div>
    </LoadingRegion>

    <ul v-if="failed.length" class="mb-4 space-y-1" role="alert">
      <li v-for="name in failed" :key="name" class="text-warning flex items-center gap-3 text-sm">
        Could not load {{ name }}.
        <button class="text-accent hover:underline" @click="loadHistory(name, true)">Retry</button>
      </li>
    </ul>

    <div v-if="loadingNames.length && !datasets.length" class="mb-2">
      <span class="sr-only" role="status">Loading comparison</span>
      <SkeletonChart height="400px" />
    </div>

    <div
      v-else-if="datasets.length"
      class="glass-card min-h-[300px] overflow-hidden p-6 transition-opacity md:h-[400px]"
      :class="loadingNames.length ? 'opacity-60' : ''"
      :aria-busy="loadingNames.length > 0"
    >
      <ClientOnly>
        <ComparisonChart :datasets="datasets" />
        <template #fallback>
          <div class="bg-surface-hover h-full animate-pulse rounded-lg" aria-hidden="true" />
        </template>
      </ClientOnly>
    </div>

    <div v-else class="glass-card p-8 text-center">
      <p class="text-text-secondary">Select up to 5 trends above to compare.</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useTrendsStore, trendsKeys } from '~/stores/trends'

useHead({ title: 'Compare — TrendByte' })

const config = useRuntimeConfig()
const baseUrl = config.public.apiUrl
const { hooks } = useApiSlow()

const store = useTrendsStore()
const trendsKey = trendsKeys.trends(30, 20)
const availableTrends = computed(() => store.getTrends(30, 20).map((t) => t.name))
const namesError = computed(() => store.errorFor(trendsKey))
const namesLoading = computed(() => !availableTrends.value.length && !namesError.value)
const retryNames = () => store.fetchTrends(30, 20, true)

onMounted(() => store.fetchTrends(30, 20))

const MAX_SELECTED = 5
const selected = ref<string[]>([])

type History = { name: string; labels: string[]; values: number[] }
const histories = ref<Record<string, History>>({})
const loadingNames = ref<string[]>([])
const failed = ref<string[]>([])

const loadHistory = async (name: string, force = false) => {
  if (!force && histories.value[name]) return
  failed.value = failed.value.filter((n) => n !== name)
  loadingNames.value = [...loadingNames.value, name]
  try {
    const data = await apiRequest<{ history: { score: number; calculated_at: string }[] }>(
      `${baseUrl}/api/trends/${toSlug(name)}`,
      hooks,
    )
    const history = data?.history || []
    histories.value[name] = {
      name,
      labels: history.map((h) =>
        new Date(h.calculated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      ),
      values: history.map((h) => Math.round(h.score)),
    }
  } catch {
    failed.value = [...failed.value, name]
  } finally {
    loadingNames.value = loadingNames.value.filter((n) => n !== name)
  }
}

const toggle = (name: string) => {
  if (selected.value.includes(name)) {
    selected.value = selected.value.filter((n) => n !== name)
    failed.value = failed.value.filter((n) => n !== name)
  } else if (selected.value.length < MAX_SELECTED) {
    selected.value = [...selected.value, name]
    loadHistory(name)
  }
}

const datasets = computed(() =>
  selected.value.map((n) => histories.value[n]).filter((h): h is History => !!h),
)
</script>
