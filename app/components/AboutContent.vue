<template>
  <div class="lg:grid lg:grid-cols-[10rem_minmax(0,1fr)] lg:gap-12">
    <nav aria-label="On this page" class="mb-8 lg:mb-0">
      <ul
        class="text-text-secondary flex flex-wrap gap-x-4 gap-y-1 text-sm lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:flex-col lg:gap-y-0.5 lg:overflow-y-auto"
      >
        <li v-for="item in toc" :key="item.id">
          <a
            :href="`#${item.id}`"
            :aria-current="activeId === item.id ? 'true' : undefined"
            class="hover:text-text block py-1 lg:border-l-2 lg:pl-3"
            :class="
              activeId === item.id
                ? 'text-text lg:border-accent font-medium'
                : 'lg:border-transparent'
            "
          >
            {{ item.title }}
          </a>
        </li>
      </ul>
    </nav>

    <div class="max-w-4xl min-w-0">
      <dl
        class="text-text-secondary mb-12 flex flex-wrap items-center gap-y-2 text-sm"
        data-test="meta"
      >
        <div class="flex items-baseline gap-1.5 pr-4">
          <dt class="text-text-muted">Score</dt>
          <dd class="text-text font-medium tabular-nums">
            {{ data.score.name }}, version {{ data.score.version }}
          </dd>
        </div>
        <div class="border-border flex items-baseline gap-1.5 border-l px-4">
          <dt class="text-text-muted">Data since</dt>
          <dd class="text-text font-medium tabular-nums">
            {{ formatAboutDate(data.coverage.mentions_since) }}
          </dd>
        </div>
        <div class="border-border flex items-baseline gap-1.5 border-l pl-4">
          <dt class="text-text-muted">Approved technologies</dt>
          <dd class="text-text font-medium tabular-nums">
            {{ data.review.approved.toLocaleString('en-US') }}
          </dd>
        </div>
      </dl>

      <div class="space-y-14">
        <DocSection id="score" title="Emergence score" number="1">
          <FormulaView :text="data.score.formula" />

          <div v-if="constants.length" class="mt-8 overflow-x-auto">
            <table class="doc-table">
              <caption>
                Parameters of the emergence score, version
                {{
                  data.score.version
                }}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Parameter</th>
                  <th scope="col" class="num">Value</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="c in constants" :key="c.key">
                  <td class="text-text">{{ c.label }}</td>
                  <td class="num text-text">{{ c.value }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </DocSection>

        <DocSection id="predictions" title="Predictions" number="2">
          <div class="doc-callout">
            <h3 class="text-text text-sm font-semibold">What counts as a hit</h3>
            <p class="text-text-secondary mt-1 text-sm leading-relaxed">{{ data.labels.hit }}</p>
            <p class="text-text-muted mt-2 text-xs tabular-nums">
              Horizon: {{ data.labels.horizon_days }} days
            </p>
          </div>

          <dl class="mt-8 space-y-4 text-sm">
            <div v-for="l in labels" :key="l.term">
              <dt class="text-text font-semibold">{{ l.term }}</dt>
              <dd class="text-text-secondary mt-1 leading-relaxed">{{ l.text }}</dd>
            </div>
          </dl>

          <h3 class="text-text mt-10 mb-3 text-base font-semibold">Benchmark</h3>
          <div class="border-border-subtle bg-surface overflow-x-auto rounded-md border p-3">
            <table class="doc-table" data-test="benchmark">
              <caption>
                {{
                  benchmarkCaption
                }}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Model</th>
                  <th v-for="m in BASELINE_METRICS" :key="m" scope="col" class="num">
                    {{ metricHeader(m) }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="r in benchmark"
                  :key="r.id"
                  :data-test="r.kind === 'model' ? 'benchmark-model' : 'benchmark-baseline'"
                  :class="r.kind === 'model' ? 'text-text font-semibold' : 'text-text-secondary'"
                >
                  <td
                    class="whitespace-nowrap"
                    :class="
                      r.kind === 'model'
                        ? 'border-l-accent border-l-2'
                        : 'border-l-2 border-l-transparent'
                    "
                  >
                    {{ r.name }}<span v-if="r.version !== null"> v{{ r.version }}</span>
                  </td>
                  <td
                    v-for="c in r.cells"
                    :key="c.key"
                    class="num"
                    :class="c.best ? 'text-text font-bold' : ''"
                  >
                    {{ c.value }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <template v-if="supporting.length">
            <h3 class="text-text mt-10 mb-3 text-base font-semibold">Supporting classifiers</h3>
            <div class="overflow-x-auto">
              <table class="doc-table" data-test="supporting">
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col" class="num">Version</th>
                    <th scope="col">Status</th>
                    <th scope="col">Trained</th>
                    <th scope="col">Metrics</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="m in supporting" :key="`${m.name}-${m.version}`">
                    <td class="text-text">{{ m.name }}</td>
                    <td class="num">{{ m.version }}</td>
                    <td class="whitespace-nowrap">{{ m.is_active ? 'Active' : 'Inactive' }}</td>
                    <td class="whitespace-nowrap">{{ formatAboutDate(m.created_at) }}</td>
                    <td class="whitespace-nowrap">
                      <template v-if="modelMetricRows(m.metrics).length">
                        <span v-for="(row, i) in modelMetricRows(m.metrics)" :key="row.key">
                          <span v-if="i > 0">, </span>{{ row.label }}
                          <span class="text-text font-medium">{{ row.value }}</span>
                        </span>
                      </template>
                      <template v-else>n/a</template>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
        </DocSection>

        <DocSection id="sources" title="Data sources" number="3">
          <div class="overflow-x-auto">
            <table class="doc-table">
              <thead>
                <tr>
                  <th scope="col">Source</th>
                  <th scope="col">Description</th>
                  <th scope="col">Last seen</th>
                  <th scope="col" class="num">Mentions (14 days)</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="s in sources"
                  :key="s.name"
                  data-test="source-row"
                  :class="sourceHasData(s) ? '' : 'text-text-muted'"
                >
                  <td
                    class="font-medium whitespace-nowrap"
                    :class="sourceHasData(s) ? 'text-text' : 'text-text-muted'"
                  >
                    {{ s.name }}
                  </td>
                  <td :class="sourceHasData(s) ? 'text-text-secondary' : ''">
                    {{ s.description || 'n/a' }}
                  </td>
                  <td class="whitespace-nowrap">
                    {{ s.last_at ? formatAboutDate(s.last_at) : 'No data yet' }}
                  </td>
                  <td class="num whitespace-nowrap">
                    <span class="inline-flex items-center justify-end gap-3">
                      <span
                        class="bg-surface-hover hidden h-1.5 w-24 overflow-hidden rounded-sm sm:inline-block"
                        aria-hidden="true"
                      >
                        <span
                          class="bg-accent-dim block h-full"
                          :style="{ width: `${barPercent(s.mentions_14d, maxMentions)}%` }"
                        />
                      </span>
                      <span class="inline-block min-w-[3ch] text-right">{{
                        s.mentions_14d.toLocaleString('en-US')
                      }}</span>
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </DocSection>

        <DocSection id="coverage" title="Coverage and review" number="4">
          <dl class="text-sm">
            <div
              v-for="c in coverage"
              :key="c.term"
              class="border-border-subtle flex flex-col gap-0.5 border-b py-2 first:border-t sm:flex-row sm:gap-6"
            >
              <dt class="text-text-secondary sm:w-48 sm:shrink-0">{{ c.term }}</dt>
              <dd class="text-text tabular-nums">{{ c.value }}</dd>
            </div>
          </dl>

          <h3 class="text-text mt-10 mb-3 text-base font-semibold">Review status</h3>
          <div
            class="bg-surface-hover flex h-3 w-full overflow-hidden rounded-sm"
            role="img"
            :aria-label="reviewLabel"
            data-test="review-bar"
          >
            <div
              v-for="p in review.parts"
              :key="p.key"
              :class="reviewColor[p.key]"
              :style="{ width: `${p.percent}%` }"
            />
          </div>
          <ul class="text-text-secondary mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm tabular-nums">
            <li v-for="p in review.parts" :key="p.key" class="flex items-center gap-2">
              <span
                class="inline-block h-2 w-2 rounded-sm"
                :class="reviewColor[p.key]"
                aria-hidden="true"
              />
              {{ p.label }}
              <span class="text-text font-medium">{{ p.count.toLocaleString('en-US') }}</span>
            </li>
          </ul>

          <p
            v-if="data.review.process"
            class="text-text-secondary mt-6 max-w-prose text-sm leading-relaxed"
          >
            {{ data.review.process }}
          </p>
        </DocSection>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { MethodologyResponse } from '~/types'
import {
  BASELINE_METRICS,
  barPercent,
  benchmarkRows,
  constantRows,
  formatAboutDate,
  groupModels,
  humanizeKey,
  modelMetricRows,
  reviewShares,
  sortSources,
  sourceHasData,
} from '~/utils/aboutData'

const props = defineProps<{ data: MethodologyResponse }>()

const toc = [
  { id: 'score', title: 'Emergence score' },
  { id: 'predictions', title: 'Predictions' },
  { id: 'sources', title: 'Data sources' },
  { id: 'coverage', title: 'Coverage and review' },
]

const constants = computed(() => constantRows(props.data.score.constants))
const grouped = computed(() => groupModels(props.data.predictions.models))
const supporting = computed(() => grouped.value.supporting)
const benchmark = computed(() =>
  benchmarkRows(props.data.predictions.models, props.data.predictions.baselines),
)
const sources = computed(() => sortSources(props.data.sources))
const maxMentions = computed(() => Math.max(0, ...sources.value.map((s) => s.mentions_14d || 0)))
const review = computed(() => reviewShares(props.data.review))

const labels = computed(() => {
  const l = props.data.labels.trend_model_labels
  return [
    { term: 'Label A', text: l?.A ?? 'n/a' },
    { term: 'Label B', text: l?.B ?? 'n/a' },
  ]
})

const coverage = computed(() => [
  { term: 'Mentions since', value: formatAboutDate(props.data.coverage.mentions_since) },
  { term: 'Daily statistics since', value: formatAboutDate(props.data.coverage.stats_since) },
  { term: 'Trends v2 since', value: formatAboutDate(props.data.coverage.trends_v2_since) },
])

const benchmarkCaption = computed(() => {
  const m = grouped.value.benchmark[0]
  if (!m) return 'Benchmark metrics and baselines.'
  return `${m.name} model version ${m.version}, created ${formatAboutDate(m.created_at)}. Best value per column in bold.`
})

const reviewColor: Record<string, string> = {
  approved: 'bg-success',
  candidate: 'bg-text-muted',
  rejected: 'bg-red',
}

const reviewLabel = computed(() =>
  review.value.parts.map((p) => `${p.label} ${p.count.toLocaleString('en-US')}`).join(', '),
)

function metricHeader(key: string): string {
  switch (key) {
    case 'pr_auc':
      return 'PR AUC'
    case 'roc_auc':
      return 'ROC AUC'
    case 'precision_at_10':
      return 'Precision@10'
    default:
      return humanizeKey(key).replace(/^./, (c) => c.toUpperCase())
  }
}

// Highlight the section nearest the top of the viewport in the table of contents.
const activeId = ref(toc[0]!.id)
let observer: IntersectionObserver | null = null

onMounted(() => {
  if (typeof IntersectionObserver === 'undefined') return
  const visible = new Set<string>()
  observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target.id)
        else visible.delete(e.target.id)
      }
      const first = toc.find((t) => visible.has(t.id))
      if (first) activeId.value = first.id
    },
    { rootMargin: '-80px 0px -60% 0px' },
  )
  for (const t of toc) {
    const el = document.getElementById(t.id)
    if (el) observer.observe(el)
  }
})

onBeforeUnmount(() => observer?.disconnect())
</script>
