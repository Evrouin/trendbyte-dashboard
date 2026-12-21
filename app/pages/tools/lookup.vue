<template>
  <div>
    <PageHeader
      title="Tech lookup"
      lead="Look up the emergence score, growth and history of any tracked technology."
    />

    <section class="mb-8 max-w-xl" aria-label="Search">
      <TechSearchInput
        v-model="typed"
        :suggestions="suggestions"
        label="Search technologies"
        placeholder="Search technologies, for example React"
        @select="lookup"
        @submit="lookup"
      />
      <p v-if="!name && trySuggestions.length" class="text-text-secondary mt-3 text-sm">
        Try:
        <template v-for="(t, i) in trySuggestions" :key="t">
          <button
            type="button"
            class="text-accent min-h-11 hover:underline md:min-h-0"
            data-test="try"
            @click="lookup(t)"
          >
            {{ t }}
          </button>
          <span v-if="i < trySuggestions.length - 1" aria-hidden="true">, </span>
        </template>
      </p>
    </section>

    <div aria-live="polite" class="sr-only" data-test="live">{{ liveMessage }}</div>

    <div v-if="status === 'loading'" aria-hidden="true">
      <SkeletonCard :lines="4" padding="p-6" />
    </div>

    <TechBrief v-else-if="status === 'ok' && data" :detail="data" />

    <EmptyState
      v-else-if="status === 'notFound'"
      :title="`No data for “${name}”`"
      description="That name is not tracked yet."
      role="status"
    >
      <template v-if="alternatives.length" #actions>
        <span class="text-text-muted w-full text-xs">Did you mean</span>
        <button
          v-for="a in alternatives"
          :key="a"
          type="button"
          class="text-accent min-h-11 hover:underline md:min-h-0"
          data-test="alternative"
          @click="lookup(a)"
        >
          {{ a }}
        </button>
      </template>
      <template v-else #actions>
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

    <EmptyState
      v-else
      title="Search for a technology"
      description="Pick one from the suggestions to see its score, history and the reasons behind it."
    />
  </div>
</template>

<script setup lang="ts">
import { useQueryState, queryString } from '~/composables/useQueryState'
import { useTrendDetail } from '~/composables/useTrendDetail'
import { didYouMean } from '~/utils/techBrief'

useHead({ title: 'Tech lookup — TrendByte' })

const { names: allNames } = useTechNames()

// The URL carries the display name, so a lookup survives a reload and can be shared.
const name = useQueryState('name', queryString())
const typed = ref(name.value)

const { data, status: rawStatus, error, retry } = useTrendDetail(name)
// Loading starts after mount, so a name that has not started yet still shows the placeholder.
const status = computed(() =>
  name.value && rawStatus.value === 'idle' ? 'loading' : rawStatus.value,
)

const lookup = (n: string) => {
  const clean = n.trim()
  if (!clean) return
  typed.value = clean
  name.value = clean
}

// Typing never clears the result on screen. Only choosing a name starts a new lookup.
const suggestions = computed(() => {
  const q = typed.value.trim().toLowerCase()
  if (!q || q === name.value.toLowerCase()) return []
  return allNames.value.filter((n) => n.toLowerCase().includes(q)).slice(0, 8)
})

const alternatives = computed(() => didYouMean(name.value, allNames.value))

const { data: top } = useApiRequest<{ trends: { name: string }[] }>(
  'lookup-suggestions',
  '/api/trends',
  { params: { days: 7, limit: 6 } },
)
const trySuggestions = computed(() => (top.value?.trends ?? []).map((t) => t.name).slice(0, 5))

const liveMessage = computed(() => {
  if (status.value === 'ok' && data.value) return `Showing ${data.value.trend.name}`
  if (status.value === 'notFound') return `No data for ${name.value}`
  if (status.value === 'error') return `Could not load ${name.value}`
  return ''
})
</script>
