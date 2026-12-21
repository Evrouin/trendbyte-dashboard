<template>
  <div>
    <h1 class="mb-2 text-3xl font-extrabold">Categories</h1>
    <p class="text-text-secondary mb-6">Technologies grouped by domain and use case.</p>

    <LoadingRegion
      :loading="loading"
      :refreshing="refreshing"
      :error="error"
      :empty="!data?.categories?.length"
      empty-message="No categories available yet."
      @retry="retry"
    >
      <template #skeleton>
        <div class="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <div v-for="n in 6" :key="n" class="glass-card animate-pulse p-6" aria-hidden="true">
            <div class="mb-4 flex items-center justify-between">
              <div class="bg-surface-hover h-5 w-24 rounded" />
              <div class="bg-surface-hover h-5 w-20 rounded-full" />
            </div>
            <div class="bg-surface-hover mb-4 h-[180px] rounded-lg" />
            <div class="space-y-2">
              <div v-for="r in 3" :key="r" class="bg-surface-hover h-9 rounded-lg" />
            </div>
          </div>
        </div>
      </template>

      <div class="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div
          v-for="cat in data?.categories"
          :key="cat.category"
          class="glass-card min-w-0 overflow-hidden p-6"
        >
          <div class="mb-4 flex items-center justify-between">
            <h3 class="text-lg font-bold">{{ formatCategory(cat.category) }}</h3>
            <span
              class="rounded-full px-2.5 py-0.5 text-xs font-semibold"
              :class="categoryColor(cat.category)"
            >
              {{ cat.trends.length }} trending
            </span>
          </div>

          <div v-if="cat.trends.length" class="glass-card mb-4 p-4" style="height: 180px">
            <ClientOnly>
              <BarChart
                :labels="cat.trends.map((t) => t.name)"
                :values="cat.trends.map((t) => Math.round(t.score))"
              />
              <template #fallback>
                <div class="bg-surface-hover h-full animate-pulse rounded-lg" aria-hidden="true" />
              </template>
            </ClientOnly>
          </div>

          <div v-if="cat.trends.length" class="space-y-2">
            <div
              v-for="(t, i) in cat.trends"
              :key="t.name"
              class="border-border-subtle flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
            >
              <div class="flex items-center gap-2">
                <span class="text-text-muted">{{ i + 1 }}.</span>
                <NuxtLink :to="trendPath(t.name)" class="text-accent hover:underline">
                  <TechIcon :name="t.name" size="sm" /> {{ t.name }}
                </NuxtLink>
              </div>
              <span class="text-text-secondary" title="Emergence score (0-100)">{{
                Math.round(t.score)
              }}</span>
            </div>
          </div>
          <p v-else class="text-text-muted text-sm">No trending data yet</p>
        </div>
      </div>
    </LoadingRegion>
  </div>
</template>

<script setup lang="ts">
useHead({ title: 'Categories — TrendByte' })
const { data, error, loading, refreshing, retry } = useApiRequest<{
  categories: { category: string; trends: { name: string; mentions: number; score: number }[] }[]
}>('categories', '/api/trends/by-category', { params: { days: 7, limit: 5 } })

const formatCategory = (cat: string) => {
  const names: Record<string, string> = {
    ai: 'AI',
    web: 'Web',
    devops: 'DevOps',
    languages: 'Languages',
    databases: 'Databases',
    security: 'Security',
    mobile: 'Mobile',
    gaming: 'Gaming',
    crypto: 'Crypto',
    tools: 'Tools',
  }
  return names[cat] || cat.charAt(0).toUpperCase() + cat.slice(1)
}

const categoryColor = (cat: string) => {
  const colors: Record<string, string> = {
    ai: 'bg-purple/20 text-purple',
    web: 'bg-accent/20 text-accent',
    devops: 'bg-success/20 text-success',
    languages: 'bg-warning/20 text-warning',
    databases: 'bg-yellow/20 text-yellow',
    security: 'bg-red/20 text-red',
    mobile: 'bg-pink/20 text-pink',
    gaming: 'bg-orange/20 text-orange',
    crypto: 'bg-cyan/20 text-cyan',
    tools: 'bg-teal/20 text-teal',
  }
  return colors[cat] || 'bg-accent/20 text-accent'
}
</script>
