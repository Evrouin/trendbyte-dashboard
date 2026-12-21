<template>
  <th scope="col" :aria-sort="ariaSort" :class="{ num: numeric }">
    <button
      type="button"
      class="sortable-header focus-visible:outline-accent hover:text-text inline-flex min-h-6 items-center gap-1 uppercase"
      :class="{ 'flex-row-reverse': numeric, 'text-text': active }"
      @click="$emit('toggle')"
    >
      <span>{{ label }}</span>
      <span aria-hidden="true" class="w-3 text-center">{{ arrow }}</span>
      <span class="sr-only">{{ srText }}</span>
    </button>
  </th>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  label: string
  numeric?: boolean
  /** Current direction when this column is the sorted one, otherwise null. */
  direction: 'asc' | 'desc' | null
}>()

defineEmits<{ (e: 'toggle'): void }>()

const active = computed(() => props.direction !== null)
const ariaSort = computed(() =>
  props.direction === 'asc' ? 'ascending' : props.direction === 'desc' ? 'descending' : 'none',
)
const arrow = computed(() =>
  props.direction === 'asc' ? '↑' : props.direction === 'desc' ? '↓' : '',
)
const srText = computed(() =>
  props.direction === null ? ', sortable' : `, sorted ${ariaSort.value}`,
)
</script>
