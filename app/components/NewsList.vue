<template>
  <div class="overflow-x-auto">
    <table class="doc-table" aria-label="Latest posts">
      <caption>
        {{
          caption
        }}
      </caption>
      <thead>
        <tr>
          <th scope="col" class="w-px">Time (UTC)</th>
          <th scope="col" class="hidden md:table-cell">Source</th>
          <th scope="col">Post</th>
          <th scope="col" class="hidden md:table-cell">Technology</th>
          <th scope="col" class="num hidden sm:table-cell">Points</th>
        </tr>
      </thead>
      <tbody v-for="g in groups" :key="g.day" data-test="day">
        <tr>
          <th
            scope="colgroup"
            colspan="5"
            class="!text-text !border-t-0 !pt-6 !text-sm !font-semibold !normal-case"
            data-test="day-heading"
          >
            {{ g.heading }}
          </th>
        </tr>
        <tr v-for="(item, i) in g.items" :key="`${item.url}-${i}`" data-test="item">
          <td class="text-text-muted whitespace-nowrap tabular-nums">
            {{ newsTime(item.collected_at) }}
          </td>
          <td class="text-text-secondary hidden whitespace-nowrap md:table-cell">
            {{ item.source }}
          </td>
          <td>
            <a
              :href="item.url"
              target="_blank"
              rel="noopener noreferrer"
              class="text-text hover:text-accent line-clamp-2 break-words hover:underline"
            >
              {{ headline(item) }}<span class="sr-only"> (opens in a new tab)</span>
            </a>
            <span class="text-text-muted mt-0.5 block text-xs md:hidden">
              {{ item.source }}<template v-if="item.name"> · {{ item.name }}</template
              ><template v-if="item.stars"> · {{ formatCount(item.stars) }} points</template>
            </span>
          </td>
          <td class="hidden md:table-cell">
            <span v-if="item.name" class="inline-flex items-center gap-2">
              <TechIcon :name="item.name" size="sm" />
              <NuxtLink :to="trendPath(item.name)" class="hover:text-accent hover:underline">
                {{ item.name }}
              </NuxtLink>
            </span>
            <span v-else class="text-text-muted">n/a</span>
          </td>
          <td class="num hidden sm:table-cell">
            {{ item.stars ? formatCount(item.stars) : 'n/a' }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import TechIcon from './TechIcon.vue'
import { formatCount } from '../utils/formatTrend'
import { groupByDay, headline, newsTime, pointsCaption, type NewsLike } from '../utils/news'
import { trendPath } from '../utils/trendPath'

const props = defineProps<{ items: NewsLike[]; now?: number }>()

const groups = computed(() => groupByDay(props.items, props.now))
const caption = computed(() => pointsCaption([...new Set(props.items.map((i) => i.source))]))
</script>
