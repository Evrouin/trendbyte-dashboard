<template>
  <div>
    <PageHeader title="News" :lead="lead">
      <template v-if="rangeLabel" #meta>
        {{ countLabel }}
      </template>
    </PageHeader>

    <div class="mb-8 flex flex-wrap items-end gap-x-6 gap-y-4" data-test="filters">
      <div class="w-full min-w-0 sm:w-64">
        <label for="news-search" class="text-text-muted mb-1 block text-xs"> Search news </label>
        <input
          id="news-search"
          v-model="search"
          type="search"
          autocomplete="off"
          maxlength="100"
          class="border-border bg-surface text-text focus:border-accent min-h-11 w-full rounded-lg border px-4 py-2 text-sm outline-none md:min-h-0"
        />
      </div>
      <div>
        <label for="news-source" class="text-text-muted mb-1 block text-xs">Source</label>
        <select
          id="news-source"
          :value="activeSource"
          class="border-border bg-surface text-text min-h-11 rounded-lg border px-3 py-2 text-sm md:min-h-0"
          data-test="source"
          @change="filterBySource(($event.target as HTMLSelectElement).value)"
        >
          <option v-for="s in sources" :key="s" :value="s">
            {{ s === 'all' ? 'All sources' : s }}
          </option>
        </select>
      </div>
      <div>
        <span class="text-text-muted mb-1 block text-xs">Dates</span>
        <DateRangePicker v-model="dateRange" />
      </div>
    </div>

    <LoadingRegion
      :loading="loading"
      :refreshing="refreshing"
      :error="error"
      :empty="!loaded"
      @retry="reload"
    >
      <template #skeleton><SkeletonTable :rows="8" :cols="4" /></template>

      <NewsList v-if="filteredNews.length" :items="filteredNews" />
      <EmptyState v-else :title="emptyTitle" role="status">
        <template #actions>
          <button
            v-if="search"
            type="button"
            class="text-accent min-h-11 hover:underline md:min-h-0"
            @click="clearSearch"
          >
            Clear search
          </button>
          <button
            v-if="activeSource !== 'all'"
            type="button"
            class="text-accent min-h-11 hover:underline md:min-h-0"
            @click="filterBySource('all')"
          >
            Show all sources
          </button>
        </template>
      </EmptyState>

      <div v-if="hasMore" class="mt-6">
        <button
          type="button"
          class="text-accent min-h-11 hover:underline disabled:opacity-60 md:min-h-0"
          :disabled="loadingMore"
          data-test="more"
          @click="loadMore"
        >
          {{ loadingMore ? 'Loading' : `Show ${pageSize} more (${items.length} loaded)` }}
        </button>
      </div>
      <p v-else-if="atCap" class="text-text-muted mt-6 text-xs" data-test="cap-note">
        Showing the newest {{ MAX_LIMIT }} {{ query ? 'matches' : 'posts' }}. Narrow the dates or
        source to see older posts.
      </p>
    </LoadingRegion>

    <p class="sr-only" role="status" aria-live="polite" data-test="announce">{{ announce }}</p>
  </div>
</template>

<script setup lang="ts">
import { useTrendsStore, trendsKeys, type NewsItem } from '~/stores/trends'
import { rangeText } from '~/utils/news'
import { useQueryState, queryString } from '~/composables/useQueryState'

useHead({ title: 'News — TrendByte' })

const store = useTrendsStore()
const today = new Date()
const sevenDaysAgo = new Date(today.getTime() - 7 * 86400000)
const toDateStr = (d: Date) => d.toISOString().slice(0, 10)

const pageSize = 30
/** The most posts one request may ask for. */
const MAX_LIMIT = 200
const MIN_QUERY = 2
const MAX_QUERY = 100
const DEBOUNCE_MS = 300
const activeSource = ref('all')
/** What the box shows, and what the URL keeps as ?q=. */
const search = useQueryState('q', queryString())
/** The search that was sent: trimmed, at least two characters, otherwise empty. */
const normalize = (text: string) => {
  const t = text.trim().slice(0, MAX_QUERY)
  return t.length >= MIN_QUERY ? t : ''
}
const query = ref(normalize(search.value))
const dateRange = ref({ from: toDateStr(sevenDaysAgo), to: toDateStr(today) })
const sources = computed(() => ['all', ...[...(store.stats?.active_sources || [])].sort()])

const limit = ref(pageSize)
const items = ref<NewsItem[]>([])
/** True once a request has succeeded, so later refetches dim instead of showing a skeleton. */
const loaded = ref(false)
const busy = ref(false)
const loadingMore = ref(false)
const currentKey = ref('')
const announce = ref('')
let requestId = 0
let previousLimit = pageSize
let timer: ReturnType<typeof setTimeout> | undefined

const params = computed(() => {
  const p: Record<string, string | number> = { limit: limit.value }
  if (query.value) p.q = query.value
  if (activeSource.value !== 'all') p.source = activeSource.value
  if (dateRange.value.from) p.from_date = dateRange.value.from
  if (dateRange.value.to) p.to_date = dateRange.value.to
  return p
})

const error = computed(() => (currentKey.value ? store.errorFor(currentKey.value) : null))
const loading = computed(() => !loaded.value && !error.value)
const refreshing = computed(() => loaded.value && busy.value && !loadingMore.value)
const hasMore = computed(() => items.value.length >= limit.value && limit.value < MAX_LIMIT)
const atCap = computed(() => items.value.length >= MAX_LIMIT && limit.value >= MAX_LIMIT)

const load = async () => {
  const id = ++requestId
  const p = params.value
  currentKey.value = trendsKeys.news(p)
  busy.value = true
  await store.fetchNews(p)
  if (id !== requestId) return // a newer request superseded this one
  busy.value = false
  if (!store.errorFor(currentKey.value)) {
    const before = items.value.length
    items.value = store.getNews(p)
    loaded.value = true
    if (loadingMore.value)
      announce.value = `${items.value.length - before} more items loaded, ${items.value.length} in total.`
    else if (query.value) {
      const n = filteredNews.value.length
      announce.value = n
        ? `${n} ${n === 1 ? 'result' : 'results'} for ${query.value}.`
        : `No results for ${query.value}.`
    }
  } else if (loadingMore.value) {
    limit.value = previousLimit // keep the button usable after a failed "Show more"
  }
  loadingMore.value = false
}

/** Filters changed: start again from the first page. */
const reload = () => {
  limit.value = pageSize
  announce.value = ''
  // A new filter must not leave the old filter's items on screen if the request fails.
  loadingMore.value = false
  loaded.value = false
  items.value = []
  return load()
}

onMounted(() => {
  store.fetchStats()
  load()
})

watch(dateRange, reload, { deep: true })

/** Sends the typed text to the API, unless it is the search that is already showing. */
const applySearch = () => {
  const next = normalize(search.value)
  if (next === query.value) return
  query.value = next
  return reload()
}

// Wait for a pause in typing. An empty box applies at once, so clearing is not delayed.
watch(search, (text) => {
  clearTimeout(timer)
  if (!text) {
    applySearch()
    return
  }
  timer = setTimeout(applySearch, DEBOUNCE_MS)
})
onBeforeUnmount(() => clearTimeout(timer))

const clearSearch = () => {
  search.value = ''
  clearTimeout(timer)
  return applySearch()
}

// Posts without a usable date cannot be placed in a day, so they are left out of the list and
// the count alike.
const dated = computed(() => items.value.filter((i) => !Number.isNaN(Date.parse(i.collected_at))))

const filteredNews = computed(() => {
  // The API does the search. This only keeps an older API that ignores q from showing every post.
  if (!query.value) return dated.value
  const q = query.value.toLowerCase()
  return dated.value.filter(
    (item) => item.name?.toLowerCase().includes(q) || item.description?.toLowerCase().includes(q),
  )
})

const filterBySource = (source: string) => {
  activeSource.value = source
  return reload()
}

const loadMore = () => {
  loadingMore.value = true
  previousLimit = limit.value
  limit.value = Math.min(limit.value + pageSize, MAX_LIMIT)
  return load()
}

const lead = computed(() => {
  const n = Math.max(0, sources.value.length - 1)
  return n ? `Posts collected from ${n} sources.` : 'Posts collected from developer communities.'
})
const rangeLabel = computed(() => rangeText(dateRange.value.from, dateRange.value.to))

const countLabel = computed(() => {
  const n = filteredNews.value.length
  const match = query.value ? ` matching “${query.value}”` : ''
  return `${n} ${n === 1 ? 'item' : 'items'}${match}, ${rangeLabel.value}`
})

const emptyTitle = computed(() => {
  const bits: string[] = []
  if (query.value) bits.push(`matching “${query.value}”`)
  if (activeSource.value !== 'all') bits.push(`from ${activeSource.value}`)
  return bits.length ? `No items ${bits.join(' ')} in this period` : 'No items in this period'
})
</script>
