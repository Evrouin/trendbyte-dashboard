<template>
  <div>
    <h1 class="mb-2 text-3xl font-extrabold">Watchlist</h1>
    <p class="text-text-secondary mb-6">Track technologies you care about.</p>

    <div class="mb-6 max-w-md">
      <TechSearchInput
        v-model="query"
        :suggestions="suggestions"
        label="Add a technology"
        placeholder="Add a technology..."
        @select="addTech"
        @submit="addTech"
      />
    </div>

    <ClientOnly>
      <div
        v-if="watchlist.list.value.length"
        class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
      >
        <div
          v-for="name in watchlist.list.value"
          :key="name"
          class="border-border bg-surface relative rounded-lg border p-4"
        >
          <button
            class="text-text-muted hover:text-red absolute top-3 right-3 z-10 text-lg"
            :aria-label="`Remove ${name} from watchlist`"
            @click.prevent="watchlist.remove(name)"
          >
            ×
          </button>
          <NuxtLink :to="trendPath(name)" class="block">
            <div class="mb-2 flex items-center gap-2">
              <TechIcon :name="name" size="md" />
              <span class="font-bold">{{ name }}</span>
            </div>
            <WatchlistCard :name="name" />
          </NuxtLink>
        </div>
      </div>
      <div v-else class="border-border bg-surface rounded-lg border p-8 text-center">
        <p class="text-text-secondary">Add technologies to your watchlist to track them here.</p>
      </div>
      <template #fallback>
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <SkeletonCard v-for="n in 3" :key="n" :lines="4" padding="p-4" />
        </div>
      </template>
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
useHead({ title: 'Watchlist — TrendByte' })

const { names: allNames } = useTechNames()

const watchlist = useWatchlist()
const query = ref('')

const suggestions = computed(() => {
  if (!query.value) return []
  const q = query.value.toLowerCase()
  return allNames.value.filter((n) => n.toLowerCase().includes(q) && !watchlist.has(n)).slice(0, 8)
})

const addTech = (name: string) => {
  watchlist.add(name)
  query.value = ''
}
</script>
