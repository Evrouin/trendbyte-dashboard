<template>
  <div>
    <PageHeader
      title="Watchlist"
      lead="Technologies you follow. The list is saved in this browser."
    >
      <template #meta>{{ summaryText(summary) }}</template>
      <template v-if="names.length" #actions>
        <NuxtLink
          :to="compareLink"
          class="text-accent flex min-h-11 items-center hover:underline md:min-h-0"
        >
          Compare these
        </NuxtLink>
        <button
          type="button"
          class="text-accent min-h-11 hover:underline md:min-h-0"
          data-test="copy-link"
          @click="copyLink"
        >
          Copy list link
        </button>
        <button
          type="button"
          class="text-accent min-h-11 hover:underline md:min-h-0"
          data-test="export"
          @click="exportCsv"
        >
          Export list
        </button>
      </template>
    </PageHeader>

    <section class="mb-6 max-w-md" aria-label="Add a technology">
      <TechSearchInput
        v-model="query"
        :suggestions="suggestions"
        label="Add a technology"
        placeholder="Add a technology"
        @select="addTech"
        @submit="submitTyped"
      />
      <p
        class="text-text-secondary mt-2 min-h-5 text-xs"
        role="status"
        aria-live="polite"
        data-test="add-status"
      >
        {{ addStatus }}
      </p>
    </section>

    <ClientOnly>
      <div
        v-if="pendingImport.length"
        class="border-border mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-y py-3 text-sm"
        data-test="import"
      >
        <span>
          Import {{ pendingImport.length }}
          {{ pendingImport.length === 1 ? 'technology' : 'technologies' }} from this link?
          <span class="text-text-muted">{{ pendingImport.join(', ') }}</span>
        </span>
        <button
          type="button"
          class="text-accent min-h-11 hover:underline md:min-h-0"
          data-test="import-add"
          @click="applyImport"
        >
          Add
        </button>
        <button
          type="button"
          class="text-text-secondary min-h-11 hover:underline md:min-h-0"
          data-test="import-dismiss"
          @click="clearImport"
        >
          Dismiss
        </button>
      </div>

      <template v-if="names.length">
        <p
          v-if="summary.failed"
          class="text-text-secondary mb-3 text-sm"
          role="status"
          data-test="failed-line"
        >
          {{ summary.failed }} of {{ summary.total }} could not load.
          <button
            v-if="summary.errored"
            type="button"
            class="text-accent ml-2 min-h-11 hover:underline md:min-h-0"
            @click="retryAll"
          >
            Retry all
          </button>
        </p>
        <WatchlistTable :rows="rows" @remove="remove" @retry="retry" />
      </template>

      <EmptyState
        v-else
        title="Your watchlist is empty"
        description="Add technologies to follow their score, growth and phase in one table."
      >
        <template v-if="suggested.length" #actions>
          <span class="text-text-muted w-full text-xs">Popular this week</span>
          <button
            v-for="s in suggested"
            :key="s"
            type="button"
            class="text-accent min-h-11 hover:underline md:min-h-0"
            data-test="suggested"
            @click="addTech(s)"
          >
            Add {{ s }}
          </button>
        </template>
      </EmptyState>

      <template #fallback>
        <SkeletonTable :rows="3" :cols="6" />
      </template>
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
import { useWatchlist } from '~/composables/useWatchlist'
import { useTrendDetails } from '~/composables/useTrendDetails'
import { formatDateUTC } from '~/utils/formatTrend'
import {
  buildWatchlistRows,
  exactName,
  parseImportNames,
  summarize,
  summaryText,
  watchlistCsv,
} from '~/utils/watchlist'

useHead({ title: 'Watchlist — TrendByte' })

const route = useRoute()
const router = useRouter()
const toast = useToast()
const watchlist = useWatchlist()
const { names: allNames } = useTechNames()

const names = computed(() => watchlist.list.value)
const { entries, retry, retryAll } = useTrendDetails(names)
const rows = computed(() => buildWatchlistRows(names.value, entries.value))
const summary = computed(() => summarize(rows.value))

const query = ref('')
const addStatus = ref('')

const suggestions = computed(() => {
  if (!query.value) return []
  const q = query.value.toLowerCase()
  return allNames.value.filter((n) => n.toLowerCase().includes(q) && !watchlist.has(n)).slice(0, 8)
})

const addTech = (name: string) => {
  const result = watchlist.add(name)
  addStatus.value = result.ok ? `Added ${name}.` : `${name} is already on your list.`
  query.value = ''
}

/** Enter with typed text: only a tracked technology is accepted, so typos are not saved. */
const submitTyped = (typed: string) => {
  if (!allNames.value.length) {
    addStatus.value = 'The technology list is not available right now. Try again in a moment.'
    return
  }
  const exact = exactName(allNames.value, typed)
  if (exact) addTech(exact)
  else addStatus.value = `"${typed}" is not a tracked technology. Pick one from the suggestions.`
}

const remove = (name: string) => {
  const removed = watchlist.remove(name)
  if (!removed) return
  toast.showWithAction(`Removed ${removed.name}`, {
    label: 'Undo',
    handler: () => watchlist.restore(removed.name, removed.index),
  })
}

// A shared link asks before it changes the list.
const importNames = ref(parseImportNames(route.query.names as string | string[] | undefined))
// Names are checked against the tracked list once it has loaded, so a link cannot add junk.
const pendingImport = computed(() =>
  importNames.value
    .map((n) => (allNames.value.length ? exactName(allNames.value, n) : n))
    .filter((n): n is string => !!n && !watchlist.has(n)),
)

const clearImport = () => {
  importNames.value = []
  const rest = { ...route.query }
  delete rest.names
  router.replace({ query: rest })
}

const applyImport = () => {
  const added = pendingImport.value.filter((n) => watchlist.add(n).ok).length
  toast.show(`Added ${added} ${added === 1 ? 'technology' : 'technologies'}`)
  clearImport()
}

const compareLink = computed(
  () => `/tools/compare?t=${names.value.slice(0, 5).map(encodeURIComponent).join(',')}`,
)

const copyLink = async () => {
  const url = `${window.location.origin}/tools/watchlist?names=${names.value.map(encodeURIComponent).join(',')}`
  try {
    await navigator.clipboard.writeText(url)
    toast.show('Link copied')
  } catch {
    toast.error('Could not copy the link.')
  }
}

const exportCsv = () => {
  const blob = new Blob([watchlistCsv(rows.value)], { type: 'text/csv' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `watchlist-${formatDateUTC(new Date().toISOString()).replace(/[ ,]+/g, '-')}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}

// Suggestions for an empty list: this week's top technologies.
const { data: top } = useApiRequest<{ trends: { name: string }[] }>(
  'watchlist-suggestions',
  '/api/trends',
  { params: { days: 7, limit: 8 } },
)
const suggested = computed(() =>
  (top.value?.trends ?? [])
    .map((t) => t.name)
    .filter((n) => !watchlist.has(n))
    .slice(0, 6),
)
</script>
