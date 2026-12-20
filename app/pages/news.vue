<template>
  <div>
    <div class="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div>
        <h1 class="text-3xl font-extrabold">Latest News</h1>
        <p class="text-text-secondary mt-1">
          Recent posts and articles from developer communities.
        </p>
      </div>
      <div class="flex items-center gap-3">
        <input
          v-model="search"
          type="search"
          aria-label="Search news"
          placeholder="Search..."
          class="border-border bg-surface text-text focus:border-accent w-full rounded-lg border px-4 py-2 text-sm outline-none md:w-48"
        />
        <div class="relative md:hidden">
          <button
            class="border-border bg-surface text-text hover:border-accent flex items-center gap-2 rounded-lg border px-3 py-2 text-sm whitespace-nowrap transition outline-none"
            @click="sourceDropdownOpen = !sourceDropdownOpen"
          >
            {{ activeSource === 'all' ? 'All sources' : activeSource }}
            <svg
              class="h-3 w-3 transition"
              :class="{ 'rotate-180': sourceDropdownOpen }"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
          <div
            v-if="sourceDropdownOpen"
            class="glass-card border-border absolute top-full right-0 z-40 mt-1 max-h-60 w-44 overflow-y-auto border shadow-lg"
          >
            <button
              v-for="s in sources"
              :key="s"
              class="w-full px-3 py-2 text-left text-sm transition"
              :class="
                activeSource === s
                  ? 'text-accent bg-accent/10'
                  : 'text-text-secondary hover:bg-surface-hover hover:text-text'
              "
              @click="selectSource(s)"
            >
              {{ s === 'all' ? 'All sources' : s }}
            </button>
          </div>
        </div>
        <DateRangePicker v-model="dateRange" />
      </div>
    </div>

    <div class="mb-6 hidden flex-wrap gap-2 md:flex">
      <button
        v-for="s in sources"
        :key="s"
        class="rounded-lg border px-3 py-1.5 text-xs font-medium transition"
        :class="
          activeSource === s
            ? 'border-accent bg-accent/20 text-accent'
            : 'border-border text-text-secondary hover:border-accent hover:text-accent'
        "
        @click="filterBySource(s)"
      >
        {{ s === 'all' ? 'All' : s }}
      </button>
    </div>

    <LoadingRegion
      :loading="loading"
      :refreshing="refreshing"
      :error="error"
      :empty="!filteredNews.length"
      :empty-message="search ? 'No news matches your search.' : 'No news found.'"
      @retry="load"
    >
      <template #skeleton>
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <SkeletonCard v-for="n in 6" :key="n" :lines="4" padding="p-5" />
        </div>
      </template>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <a
          v-for="item in filteredNews"
          :key="`${item.source}-${item.url}-${item.name}`"
          :href="item.url"
          target="_blank"
          rel="noopener noreferrer"
          class="glass-card hover:bg-surface-hover flex min-w-0 flex-col justify-between overflow-hidden p-5 transition"
        >
          <div>
            <p class="line-clamp-3 leading-snug font-medium">{{ item.description || item.url }}</p>
          </div>
          <div class="text-text-muted mt-4 flex flex-wrap items-center gap-2 text-xs">
            <span class="border-border-subtle rounded border px-1.5 py-0.5">{{ item.source }}</span>
            <span v-if="item.name" class="text-accent"
              ><TechIcon :name="item.name" size="sm" /> {{ item.name }}</span
            >
            <span v-if="item.stars" class="ml-auto">{{ item.stars }} pts</span>
          </div>
          <p class="text-text-muted mt-2 text-xs">{{ formatDate(item.collected_at) }}</p>
        </a>
      </div>

      <div v-if="hasMore" class="mt-6 text-center">
        <button
          class="border-border text-text-secondary hover:border-accent hover:text-accent inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-60"
          :disabled="loadingMore"
          @click="loadMore"
        >
          <span
            v-if="loadingMore"
            class="border-accent h-3.5 w-3.5 animate-spin rounded-full border-2 border-t-transparent"
            aria-hidden="true"
          />
          {{ loadingMore ? 'Loading...' : 'Load more' }}
        </button>
      </div>
    </LoadingRegion>
  </div>
</template>

<script setup lang="ts">
useHead({ title: 'News — TrendByte' })

import { useTrendsStore, trendsKeys, type NewsItem } from '~/stores/trends'

const store = useTrendsStore()
const today = new Date()
const sevenDaysAgo = new Date(today.getTime() - 7 * 86400000)
const toDateStr = (d: Date) => d.toISOString().slice(0, 10)

const pageSize = 30
const activeSource = ref('all')
const search = ref('')
const dateRange = ref({ from: toDateStr(sevenDaysAgo), to: toDateStr(today) })
const sourceDropdownOpen = ref(false)
const sources = computed(() => ['all', ...[...(store.stats?.active_sources || [])].sort()])

const limit = ref(pageSize)
const items = ref<NewsItem[]>([])
/** True once a request has succeeded, so later refetches dim instead of showing a skeleton. */
const loaded = ref(false)
const busy = ref(false)
const loadingMore = ref(false)
const currentKey = ref('')
let requestId = 0

const params = computed(() => {
  const p: Record<string, string | number> = { limit: limit.value }
  if (activeSource.value !== 'all') p.source = activeSource.value
  if (dateRange.value.from) p.from_date = dateRange.value.from
  if (dateRange.value.to) p.to_date = dateRange.value.to
  return p
})

const error = computed(() => (currentKey.value ? store.errorFor(currentKey.value) : null))
const loading = computed(() => !loaded.value && !error.value)
const refreshing = computed(() => loaded.value && busy.value && !loadingMore.value)
const hasMore = computed(() => items.value.length >= limit.value)

const load = async () => {
  const id = ++requestId
  const p = params.value
  currentKey.value = trendsKeys.news(p)
  busy.value = true
  await store.fetchNews(p)
  if (id !== requestId) return // a newer request superseded this one
  busy.value = false
  if (!store.errorFor(currentKey.value)) {
    items.value = store.getNews(p)
    loaded.value = true
  } else if (loadingMore.value) {
    limit.value -= pageSize // keep the button usable after a failed "Load more"
  }
  loadingMore.value = false
}

/** Filters changed: start again from the first page. */
const reload = () => {
  limit.value = pageSize
  return load()
}

onMounted(() => {
  store.fetchStats()
  load()
})

watch(dateRange, reload, { deep: true })

const filteredNews = computed(() => {
  if (!search.value) return items.value
  const q = search.value.toLowerCase()
  return items.value.filter(
    (item) =>
      item.name?.toLowerCase().includes(q) ||
      item.source.toLowerCase().includes(q) ||
      item.description?.toLowerCase().includes(q),
  )
})

const filterBySource = (source: string) => {
  activeSource.value = source
  return reload()
}

const selectSource = (source: string) => {
  filterBySource(source)
  sourceDropdownOpen.value = false
}

const loadMore = () => {
  loadingMore.value = true
  limit.value += pageSize
  return load()
}

const formatDate = (date: string) => {
  const d = new Date(date)
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ]
  return `${months[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCHours().toString().padStart(2, '0')}:${d.getUTCMinutes().toString().padStart(2, '0')}`
}
</script>
