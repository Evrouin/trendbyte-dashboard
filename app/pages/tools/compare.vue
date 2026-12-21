<template>
  <div>
    <PageHeader
      title="Compare"
      :lead="`Compare the emergence score history of up to ${MAX_COMPARED} technologies.`"
    >
      <template v-if="selected.length" #actions>
        <button
          type="button"
          class="text-accent min-h-11 hover:underline md:min-h-0"
          data-test="copy-link"
          @click="copyLink"
        >
          Copy link
        </button>
        <button
          type="button"
          class="text-accent min-h-11 hover:underline md:min-h-0"
          data-test="download"
          :disabled="!plotted.length"
          @click="downloadCsv"
        >
          Download CSV
        </button>
      </template>
    </PageHeader>

    <CompareSelection
      class="mb-10 block max-w-xl"
      :names="selected"
      :all-names="allNames"
      :suggested="suggested"
      @add="add"
      @remove="remove"
      @clear="selected = []"
    />

    <div class="space-y-12">
      <DocSection id="history" title="Score over time" number="1">
        <div class="mb-4 flex flex-wrap items-center gap-4">
          <SegmentedControl
            v-model="range"
            group-label="Date range"
            :options="[
              { value: '30', label: '30 days' },
              { value: '90', label: '90 days' },
              { value: 'all', label: 'All' },
            ]"
          />
          <SegmentedControl
            v-model="view"
            group-label="Chart view"
            :options="[
              { value: 'score', label: 'Score' },
              { value: 'index', label: 'Indexed to 100' },
            ]"
          />
        </div>

        <figure v-if="plotted.length">
          <div
            class="h-72 sm:h-80"
            :class="{ 'opacity-60': pendingCount > 0 }"
            :aria-busy="pendingCount > 0"
          >
            <ClientOnly>
              <ComparisonChart
                :datasets="plotted"
                :y-title="
                  view === 'index' ? 'Indexed score (100 at the start)' : 'Emergence score (0-100)'
                "
                :format-label="formatMonthDay"
              />
              <template #fallback><SkeletonChart height="100%" /></template>
            </ClientOnly>
          </div>
          <figcaption class="text-text-muted mt-2 text-xs" data-test="caption">
            Figure 1.
            {{ figureLead }}
            of {{ plottedNames }}, {{ rangeCaption(range) }}.
          </figcaption>
        </figure>
        <SkeletonChart v-else-if="pendingCount > 0" height="320px" />
        <EmptyState
          v-else
          :title="selected.length ? 'Nothing to plot yet' : 'Pick technologies to compare'"
          :description="
            selected.length
              ? 'None of the selected technologies has a score history.'
              : `Add up to ${MAX_COMPARED} technologies above. Scores are plotted by date.`
          "
        />
      </DocSection>

      <DocSection v-if="selected.length" id="table" title="Side by side" number="2">
        <CompareTable
          :rows="rows"
          :order="selected"
          :caption="rangeCaption(range)"
          @remove="remove"
          @retry="retry"
        />
      </DocSection>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useQueryState, queryEnum, queryList } from '~/composables/useQueryState'
import { useTrendDetails } from '~/composables/useTrendDetails'
import {
  MAX_COMPARED,
  RANGES,
  VIEWS,
  buildCompareRows,
  compareCsv,
  cutRange,
  hasSharedDay,
  indexSeries,
  rangeCaption,
  toSeries,
  type CompareRange,
  type CompareView,
} from '~/utils/compare'
import { formatMonthDay } from '~/utils/formatTrend'

useHead({ title: 'Compare — TrendByte' })

const toast = useToast()
const { names: allNames } = useTechNames()

// State lives in the URL, so a comparison can be shared and survives a reload.
const selected = useQueryState('t', queryList({ max: MAX_COMPARED }))
const range = useQueryState('range', queryEnum(RANGES, 'all')) as Ref<CompareRange>
const view = useQueryState('view', queryEnum(VIEWS, 'score')) as Ref<CompareView>

const { entries, retry, pendingCount } = useTrendDetails(selected, { concurrency: 3 })

const add = (name: string) => {
  if (!selected.value.some((n) => n.toLowerCase() === name.toLowerCase()))
    selected.value = [...selected.value, name].slice(0, MAX_COMPARED)
}
const remove = (name: string) => {
  selected.value = selected.value.filter((n) => n !== name)
}

const rawSeries = computed(() =>
  selected.value
    .map((n, i) => {
      const s = toSeries(n, entries.value[n]?.data ?? null)
      return s ? { ...s, colorIndex: i } : null
    })
    .filter((s): s is NonNullable<typeof s> => !!s),
)
const plotted = computed(() => {
  const cut = cutRange(rawSeries.value, range.value)
  return view.value === 'index' ? indexSeries(cut) : cut
})
// Without a day that every line shares, each line starts at 100 on its own first value.
const figureLead = computed(() => {
  if (view.value !== 'index') return 'Emergence score (0-100)'
  const base = hasSharedDay(cutRange(rawSeries.value, range.value))
    ? 'Indexed score, 100 at the first shared date'
    : 'Indexed score, 100 at each technology’s first value'
  return base
})
const plottedNames = computed(() => plotted.value.map((s) => s.name).join(', '))

const rows = computed(() => buildCompareRows(selected.value, entries.value, range.value))

const { data: top } = useApiRequest<{ trends: { name: string }[] }>(
  'compare-suggestions',
  '/api/trends',
  { params: { days: 7, limit: 6 } },
)
const suggested = computed(() => (top.value?.trends ?? []).map((t) => t.name).slice(0, 5))

const copyLink = async () => {
  try {
    await navigator.clipboard.writeText(window.location.href)
    toast.show('Link copied')
  } catch {
    toast.error('Could not copy the link.')
  }
}

const downloadCsv = () => {
  const blob = new Blob([compareCsv(plotted.value)], { type: 'text/csv' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = view.value === 'index' ? 'compare-indexed.csv' : 'compare.csv'
  a.click()
  URL.revokeObjectURL(a.href)
}
</script>
