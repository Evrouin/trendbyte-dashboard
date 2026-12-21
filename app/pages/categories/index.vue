<template>
  <div>
    <PageHeader
      title="Categories"
      lead="The highest-scoring technologies in each category over the last 7 days."
    >
      <template v-if="freshness" #meta>{{ freshness }}</template>
    </PageHeader>

    <LoadingRegion
      :loading="loading"
      :refreshing="refreshing"
      :error="error"
      :empty="!summary.length"
      empty-message="No category data yet."
      @retry="retry"
    >
      <template #skeleton><SkeletonTable :rows="6" :cols="4" /></template>

      <div class="lg:grid lg:grid-cols-[10rem_minmax(0,1fr)] lg:gap-12">
        <PageToc :items="toc" />

        <div class="min-w-0">
          <DocSection id="overview" title="Overview" number="1" class="mb-14">
            <DataTable
              :columns="summaryColumns"
              :rows="summary"
              row-key="id"
              caption="Each category's best score this week. Emergence score is 0 to 100."
              aria-label="Categories by top score"
            >
              <template #cell-label="{ row }">
                <a
                  :href="`#${row.id}`"
                  class="text-text hover:text-accent font-medium hover:underline"
                >
                  {{ row.label }}
                </a>
              </template>
              <template #cell-topName="{ row }">
                <span class="inline-flex items-center gap-2">
                  <TechIcon :name="row.topName as string" size="sm" />
                  <NuxtLink
                    :to="trendPath(row.topName as string)"
                    class="hover:text-accent hover:underline"
                  >
                    {{ row.topName }}
                  </NuxtLink>
                </span>
              </template>
              <template #cell-topScore="{ row }">{{
                formatScore(row.topScore as number)
              }}</template>
            </DataTable>
          </DocSection>

          <div class="space-y-12">
            <DocSection
              v-for="(c, i) in sections"
              :id="categoryId(c.category)"
              :key="c.category"
              :title="categoryLabel(c.category)"
              :number="i + 2"
            >
              <DataTable
                :columns="detailColumns"
                :rows="detailRows(c)"
                row-key="name"
                dense
                :aria-label="`${categoryLabel(c.category)} technologies`"
              >
                <template #cell-name="{ row }">
                  <span class="inline-flex items-center gap-2">
                    <TechIcon :name="row.name as string" size="sm" />
                    <NuxtLink
                      :to="trendPath(row.name as string)"
                      class="hover:text-accent hover:underline"
                    >
                      {{ row.name }}
                    </NuxtLink>
                  </span>
                </template>
                <template #cell-score="{ row }">{{ formatScore(row.score as number) }}</template>
                <template #cell-mentions="{ row }">
                  {{ formatCount(row.mentions as number | null) }}
                </template>
              </DataTable>
            </DocSection>
          </div>

          <p v-if="empty.length" class="text-text-muted mt-12 text-sm" data-test="empty-categories">
            No data this week: {{ empty.join(', ') }}.
          </p>
        </div>
      </div>
    </LoadingRegion>
  </div>
</template>

<script setup lang="ts">
import type { DataTableColumn } from '~/components/DataTable.vue'
import {
  categoryId,
  categoryLabel,
  emptyCategories,
  hasMentions,
  orderedSections,
  summarizeCategories,
  type CategoryEntry,
} from '~/utils/categories'
import { formatCount, formatScore } from '~/utils/formatTrend'
import { trendPath } from '~/utils/trendPath'

useHead({ title: 'Categories — TrendByte' })

const freshness = useFreshnessLabel()

const { data, error, loading, refreshing, retry } = useApiRequest<{ categories: CategoryEntry[] }>(
  'categories',
  '/api/trends/by-category',
  { params: { days: 7, limit: 5 } },
)

const categories = computed(() => data.value?.categories ?? [])
const summary = computed(() => summarizeCategories(categories.value))
const sections = computed(() => orderedSections(categories.value))
const empty = computed(() => emptyCategories(categories.value))

const toc = computed(() => [
  { id: 'overview', title: 'Overview' },
  ...sections.value.map((c) => ({ id: categoryId(c.category), title: categoryLabel(c.category) })),
])

const summaryColumns: DataTableColumn[] = [
  { key: 'label', label: 'Category' },
  { key: 'topName', label: 'Top technology' },
  { key: 'topScore', label: 'Top score', numeric: true },
  { key: 'count', label: 'Technologies listed', numeric: true, hideBelow: 'sm' },
]

const showMentions = computed(() => hasMentions(categories.value))
const detailColumns = computed<DataTableColumn[]>(() => [
  { key: 'rank', label: 'Rank', numeric: true },
  { key: 'name', label: 'Technology' },
  ...(showMentions.value ? [{ key: 'mentions', label: 'Mentions', numeric: true }] : []),
  { key: 'score', label: 'Score (0-100)', numeric: true },
])
const detailRows = (c: CategoryEntry) =>
  [...c.trends]
    .sort((a, b) => b.score - a.score)
    .map((t, i) => ({ rank: i + 1, name: t.name, mentions: t.mentions ?? null, score: t.score }))
</script>
