<template>
  <div class="space-y-6">
    <section class="glass-card p-5">
      <h2 class="text-text-secondary mb-3 text-sm font-semibold uppercase">Score</h2>
      <p class="text-lg font-bold">{{ data.score.name }}</p>
      <p class="text-text-muted mt-1 text-xs">Version {{ data.score.version }}</p>
      <p
        class="bg-surface-hover text-text mt-3 rounded-lg p-3 font-mono text-sm break-words whitespace-pre-wrap"
      >
        {{ data.score.formula }}
      </p>
      <div v-if="constants.length" class="mt-4 overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-border text-text-muted border-b text-xs uppercase">
              <th class="py-2 pr-4 font-medium">Constant</th>
              <th class="py-2 font-medium">Value</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in constants" :key="c.key" class="border-border-subtle border-b last:border-0">
              <td class="py-2 pr-4 whitespace-nowrap">{{ c.label }}</td>
              <td class="py-2 font-mono">{{ c.value }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="glass-card p-5">
      <h2 class="text-text-secondary mb-3 text-sm font-semibold uppercase">Labels</h2>
      <dl class="space-y-3 text-sm">
        <div>
          <dt class="text-text-muted text-xs uppercase">Hit</dt>
          <dd>{{ data.labels.hit }}</dd>
        </div>
        <div>
          <dt class="text-text-muted text-xs uppercase">Label A</dt>
          <dd>{{ data.labels.trend_model_labels?.A }}</dd>
        </div>
        <div>
          <dt class="text-text-muted text-xs uppercase">Label B</dt>
          <dd>{{ data.labels.trend_model_labels?.B }}</dd>
        </div>
        <div>
          <dt class="text-text-muted text-xs uppercase">Horizon (days)</dt>
          <dd>{{ data.labels.horizon_days }}</dd>
        </div>
      </dl>
    </section>

    <section class="glass-card p-5">
      <h2 class="text-text-secondary mb-3 text-sm font-semibold uppercase">Prediction models</h2>
      <p class="text-text-muted mb-3 text-xs">Source: {{ data.predictions.source }}</p>
      <div v-if="!data.predictions.models.length" class="text-text-muted text-sm">
        No models listed.
      </div>
      <ul class="space-y-4">
        <li
          v-for="m in data.predictions.models"
          :key="`${m.name}-${m.version}`"
          class="border-border-subtle rounded-lg border p-4"
        >
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-bold">{{ m.name }}</span>
            <span class="text-text-muted text-xs">v{{ m.version }}</span>
            <span
              v-if="m.is_active"
              class="bg-accent/20 text-accent rounded px-1.5 py-0.5 text-xs"
              >Active</span
            >
            <span class="text-text-muted ml-auto text-xs"
              >Trained {{ formatAboutDate(m.created_at) }}</span
            >
          </div>
          <dl class="mt-3 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
            <div v-for="row in modelMetricRows(m.metrics)" :key="row.key">
              <dt class="text-text-muted text-xs uppercase">{{ row.label }}</dt>
              <dd class="font-mono">{{ row.value }}</dd>
            </div>
          </dl>
        </li>
      </ul>

      <div v-if="baselines.length" class="mt-4 overflow-x-auto">
        <h3 class="text-text-muted mb-2 text-xs uppercase">Baselines</h3>
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-border text-text-muted border-b text-xs uppercase">
              <th class="py-2 pr-4 font-medium">Baseline</th>
              <th v-for="m in BASELINE_METRICS" :key="m" class="py-2 pr-4 font-medium">
                {{ humanizeKey(m) }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="b in baselines" :key="b.name" class="border-border-subtle border-b last:border-0">
              <td class="py-2 pr-4 whitespace-nowrap">{{ b.name }}</td>
              <td v-for="c in b.cells" :key="c.key" class="py-2 pr-4 font-mono">{{ c.value }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="glass-card p-5">
      <h2 class="text-text-secondary mb-3 text-sm font-semibold uppercase">Sources</h2>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead>
            <tr class="border-border text-text-muted border-b text-xs uppercase">
              <th class="py-2 pr-4 font-medium">Source</th>
              <th class="py-2 pr-4 font-medium">Last seen</th>
              <th class="py-2 font-medium whitespace-nowrap">Mentions (14 days)</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="s in data.sources"
              :key="s.name"
              data-test="source-row"
              class="border-border-subtle border-b align-top last:border-0"
            >
              <td class="py-2 pr-4">
                <p class="font-medium">{{ s.name }}</p>
                <p v-if="s.description" class="text-text-muted mt-0.5 text-xs">
                  {{ s.description }}
                </p>
              </td>
              <td class="py-2 pr-4 whitespace-nowrap">{{ formatAboutDate(s.last_at) }}</td>
              <td class="py-2 font-mono">{{ s.mentions_14d.toLocaleString() }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="glass-card p-5">
      <h2 class="text-text-secondary mb-3 text-sm font-semibold uppercase">Coverage</h2>
      <dl class="grid grid-cols-1 gap-3 text-sm md:grid-cols-3">
        <div>
          <dt class="text-text-muted text-xs uppercase">Mentions since</dt>
          <dd>{{ formatAboutDate(data.coverage.mentions_since) }}</dd>
        </div>
        <div>
          <dt class="text-text-muted text-xs uppercase">Stats since</dt>
          <dd>{{ formatAboutDate(data.coverage.stats_since) }}</dd>
        </div>
        <div>
          <dt class="text-text-muted text-xs uppercase">Trends v2 since</dt>
          <dd>{{ formatAboutDate(data.coverage.trends_v2_since) }}</dd>
        </div>
      </dl>
    </section>

    <section class="glass-card p-5">
      <h2 class="text-text-secondary mb-3 text-sm font-semibold uppercase">Review</h2>
      <dl class="mb-3 grid grid-cols-3 gap-3 text-sm">
        <div>
          <dt class="text-text-muted text-xs uppercase">Approved</dt>
          <dd class="font-mono">{{ data.review.approved.toLocaleString() }}</dd>
        </div>
        <div>
          <dt class="text-text-muted text-xs uppercase">Candidate</dt>
          <dd class="font-mono">{{ data.review.candidate.toLocaleString() }}</dd>
        </div>
        <div>
          <dt class="text-text-muted text-xs uppercase">Rejected</dt>
          <dd class="font-mono">{{ data.review.rejected.toLocaleString() }}</dd>
        </div>
      </dl>
      <p v-if="data.review.process" class="text-sm">{{ data.review.process }}</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { MethodologyResponse } from '~/types'
import {
  BASELINE_METRICS,
  baselineRows,
  constantRows,
  formatAboutDate,
  humanizeKey,
  modelMetricRows,
} from '~/utils/aboutData'

const props = defineProps<{ data: MethodologyResponse }>()

const constants = computed(() => constantRows(props.data.score.constants))
const baselines = computed(() => baselineRows(props.data.predictions.baselines))
</script>
