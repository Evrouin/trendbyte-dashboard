<template>
  <section ref="root" aria-label="Technologies to compare" data-test="selection">
    <TechSearchInput
      v-model="typed"
      :suggestions="suggestions"
      label="Add a technology to compare"
      :placeholder="full ? 'Remove one to add another' : 'Add a technology'"
      @select="add"
      @submit="add"
    />
    <p
      class="text-text-secondary mt-2 min-h-5 text-xs"
      role="status"
      aria-live="polite"
      data-test="status"
    >
      {{ message }}
    </p>

    <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2" data-test="chips">
      <span class="text-text-muted text-sm tabular-nums" data-test="counter">
        {{ names.length }} of {{ max }} selected
      </span>
      <span
        v-for="(n, i) in names"
        :key="n"
        class="border-border inline-flex min-h-11 items-center gap-2 rounded-md border pl-3 text-sm md:min-h-0"
        data-test="chip"
      >
        <svg width="24" height="8" viewBox="0 0 24 8" aria-hidden="true">
          <line
            x1="0"
            y1="4"
            x2="24"
            y2="4"
            :stroke="`var(${SERIES_VARS[i % SERIES_VARS.length]})`"
            stroke-width="2.5"
            :stroke-dasharray="seriesStyle(i).dash.join(' ') || undefined"
          />
        </svg>
        <span>{{ n }}</span>
        <button
          type="button"
          class="text-text-secondary hover:text-red min-h-11 min-w-11 md:min-h-0 md:min-w-0 md:px-2"
          :aria-label="`Remove ${n}`"
          data-test="remove"
          @click="removeChip(n)"
        >
          <span aria-hidden="true">×</span>
        </button>
      </span>
      <button
        v-if="names.length > 1"
        type="button"
        class="text-accent min-h-11 text-sm hover:underline md:min-h-0"
        data-test="clear"
        @click="$emit('clear')"
      >
        Clear all
      </button>
    </div>

    <p v-if="!names.length && suggested.length" class="text-text-secondary mt-3 text-sm">
      Try:
      <template v-for="(t, i) in suggested" :key="t">
        <button
          type="button"
          class="text-accent min-h-11 hover:underline md:min-h-0"
          data-test="suggested"
          @click="add(t)"
        >
          {{ t }}
        </button>
        <span v-if="i < suggested.length - 1" aria-hidden="true">, </span>
      </template>
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { SERIES_VARS, seriesStyle } from '../utils/chartTheme'
import { addBlockReason, MAX_COMPARED } from '../utils/compare'
import { exactName } from '../utils/watchlist'

const props = defineProps<{
  names: string[]
  /** Every tracked technology, used for suggestions and to validate typed names. */
  allNames: string[]
  /** Top technologies shown when nothing is selected. */
  suggested: string[]
}>()

const emit = defineEmits<{
  (e: 'add', name: string): void
  (e: 'remove', name: string): void
  (e: 'clear'): void
}>()

const root = ref<HTMLElement>()
const max = MAX_COMPARED
const typed = ref('')
const message = ref('')
const full = computed(() => props.names.length >= MAX_COMPARED)

const suggestions = computed(() => {
  const q = typed.value.trim().toLowerCase()
  if (!q) return []
  return props.allNames
    .filter((n) => n.toLowerCase().includes(q) && addBlockReason(props.names, n) === null)
    .slice(0, 8)
})

/** Removing a chip removes the button that had focus, so focus moves to the search box. */
const removeChip = (name: string) => {
  emit('remove', name)
  message.value = `Removed ${name}.`
  nextTick(() => root.value?.querySelector<HTMLInputElement>('input')?.focus())
}

const add = (raw: string) => {
  // Typed text must match a tracked name, so a typo is not added as a comparison.
  if (!props.allNames.length) {
    message.value = 'The technology list is not available right now. Try again in a moment.'
    return
  }
  const name = exactName(props.allNames, raw)
  if (!name) {
    message.value = `"${raw.trim()}" is not a tracked technology. Pick one from the suggestions.`
    return
  }
  const reason = addBlockReason(props.names, name)
  if (reason === 'full') {
    message.value = `You can compare up to ${MAX_COMPARED} technologies. Remove one to add another.`
    return
  }
  if (reason === 'duplicate') {
    message.value = `${name} is already selected.`
    return
  }
  message.value = `Added ${name}.`
  typed.value = ''
  emit('add', name)
}
</script>
