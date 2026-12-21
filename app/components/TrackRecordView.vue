<template>
  <div class="text-text-secondary text-sm">
    <div v-if="data.definition" class="mb-10">
      <h2 class="text-text mb-2 text-base font-semibold">What counts as a hit</h2>
      <div class="doc-callout">
        <p class="max-w-prose leading-relaxed" data-test="definition">{{ data.definition }}</p>
      </div>
    </div>
    <p class="text-text-muted mb-10 text-xs" data-test="pending">
      {{ data.pending }} {{ data.pending === 1 ? 'prediction is' : 'predictions are' }} still
      pending.
    </p>

    <p
      v-if="!data.models.length"
      class="border-border text-text-muted mb-10 border-y py-8 text-center"
      data-test="empty"
    >
      No predictions have resolved yet. Predictions take 7 days to resolve.
    </p>

    <DocSection v-if="data.models.length" id="summary" title="Summary" number="1" class="mb-12">
      <div class="overflow-x-auto">
        <table class="doc-table" data-test="summary-table">
          <caption>
            Lift is precision divided by base rate.
          </caption>
          <thead>
            <tr>
              <th scope="col">Model</th>
              <th scope="col" class="num">Resolved</th>
              <th scope="col" class="num">Hits</th>
              <th scope="col" class="num">Precision</th>
              <th scope="col" class="num">Base rate</th>
              <th scope="col" class="num">Lift</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="m in data.models" :key="m.model_version" data-test="model">
              <th scope="row" class="text-text font-mono !text-xs !normal-case">
                {{ m.model_version }}
              </th>
              <td class="num">{{ m.resolved }}</td>
              <td class="num">{{ m.hits }}</td>
              <td class="num">
                <span class="text-text font-semibold">{{ formatRatio(m.precision) }}</span>
                <span class="text-text-muted block text-xs" data-test="counts">
                  {{ formatHitCounts(m.hits, m.resolved, m.precision) }}
                </span>
              </td>
              <td class="num">{{ formatRatio(m.base_rate) }}</td>
              <td class="num">{{ formatLift(m.lift) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="smallSample" class="text-text-muted mt-3 text-xs" data-test="small-sample">
        Small sample: treat these percentages as provisional.
      </p>
    </DocSection>

    <DocSection
      v-if="data.models.length"
      id="weekly"
      title="Weekly results"
      number="2"
      class="mb-12"
    >
      <figure
        v-for="(m, i) in data.models"
        :key="m.model_version"
        class="mb-10 last:mb-0"
        data-test="figure"
      >
        <div v-if="weeklyChartPoints(m.weekly).length" class="h-56 sm:h-64">
          <TrackRecordChart
            :weekly="m.weekly"
            :base-rate="m.base_rate"
            :title="`Weekly precision of ${m.model_version}`"
          />
        </div>
        <p v-else class="text-text-muted py-6" data-test="no-chart">
          No week has a precision to plot.
        </p>
        <figcaption class="text-text-muted mt-2 text-xs">
          Figure {{ i + 1 }}. Weekly precision of
          <span class="font-mono">{{ m.model_version }}</span
          >.
          <template v-if="m.base_rate !== null"
            >Dashed line: base rate {{ formatRatio(m.base_rate) }}.</template
          >
        </figcaption>

        <div v-if="m.weekly.length" class="mt-4 overflow-x-auto">
          <table class="doc-table" data-test="weekly-table">
            <thead>
              <tr>
                <th scope="col">Week starting</th>
                <th scope="col" class="num">Resolved</th>
                <th scope="col" class="num">Hits</th>
                <th scope="col" class="num">Precision</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="w in m.weekly" :key="w.week" data-test="week">
                <td>{{ formatDate(w.week) }}</td>
                <td class="num">{{ w.resolved }}</td>
                <td class="num">{{ w.hits }}</td>
                <td class="num">{{ formatRatio(w.precision) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </figure>
    </DocSection>

    <DocSection v-if="data.recent.length" id="recent" title="Recent predictions" number="3">
      <div class="overflow-x-auto">
        <table class="doc-table">
          <thead>
            <tr>
              <th scope="col">Technology</th>
              <th scope="col">Model</th>
              <th scope="col">Predicted</th>
              <th scope="col" class="num">Confidence</th>
              <th scope="col">Outcome</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(r, i) in visibleRecent"
              :key="`${r.name}-${r.model_version}-${r.predicted_at}-${i}`"
              data-test="recent"
            >
              <td class="!align-middle">
                <span class="inline-flex items-center gap-2">
                  <TechIcon :name="r.name" size="sm" />
                  <NuxtLink
                    :to="trendPath(r.name)"
                    class="text-text hover:text-accent focus-visible:outline-accent break-words hover:underline focus-visible:outline-2"
                  >
                    {{ r.name }}
                  </NuxtLink>
                </span>
              </td>
              <td class="!align-middle font-mono text-xs whitespace-nowrap">
                {{ r.model_version }}
              </td>
              <td class="!align-middle whitespace-nowrap">{{ formatDate(r.predicted_at) }}</td>
              <td class="num !align-middle">{{ formatRatio(r.confidence) }}</td>
              <td data-test="outcome" class="!align-middle">
                <span class="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <svg
                    class="h-4 w-4 shrink-0"
                    :class="
                      outcomeInfo(r.outcome).kind === 'hit' ? 'text-success' : 'text-text-muted'
                    "
                    :data-icon="outcomeInfo(r.outcome).kind"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <template v-if="outcomeInfo(r.outcome).kind === 'hit'">
                      <circle cx="12" cy="12" r="9" />
                      <path d="m8 12.5 2.8 2.8L16 9.5" />
                    </template>
                    <template v-else-if="outcomeInfo(r.outcome).kind === 'miss'">
                      <circle cx="12" cy="12" r="9" />
                      <path d="m9.5 9.5 5 5m0-5-5 5" />
                    </template>
                    <template v-else-if="outcomeInfo(r.outcome).kind === 'pending'">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 7v5l3 2" />
                    </template>
                    <template v-else>
                      <circle cx="12" cy="12" r="9" />
                      <path d="M8.5 12h7" />
                    </template>
                  </svg>
                  <span :class="outcomeInfo(r.outcome).kind === 'hit' ? 'text-text' : ''">{{
                    outcomeInfo(r.outcome).label
                  }}</span>
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <button
        v-if="data.recent.length > RECENT_LIMIT"
        type="button"
        class="text-accent focus-visible:outline-accent mt-3 text-sm hover:underline focus-visible:outline-2"
        :aria-expanded="showAll"
        data-test="toggle"
        @click="showAll = !showAll"
      >
        {{ showAll ? 'Show fewer' : `Show all ${data.recent.length}` }}
      </button>
    </DocSection>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { TrackRecordResponse } from '~/types'
import { trendPath } from '~/utils/trendPath'
import {
  RECENT_LIMIT,
  formatDate,
  formatHitCounts,
  formatLift,
  formatRatio,
  isSmallSample,
  outcomeInfo,
  weeklyChartPoints,
} from '~/utils/trackRecord'

const props = defineProps<{ data: TrackRecordResponse }>()

const showAll = ref(false)
const visibleRecent = computed(() =>
  showAll.value ? props.data.recent : props.data.recent.slice(0, RECENT_LIMIT),
)
const smallSample = computed(() => props.data.models.some((m) => isSmallSample(m.resolved)))
</script>
