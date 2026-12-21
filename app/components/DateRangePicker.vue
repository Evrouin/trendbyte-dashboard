<template>
  <div ref="container" class="relative inline-block">
    <button
      ref="trigger"
      type="button"
      class="border-border bg-surface text-text hover:border-accent inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-sm transition md:min-h-0"
      :aria-expanded="open"
      :aria-controls="panelId"
      data-test="trigger"
      @click="toggle"
    >
      <svg
        class="h-4 w-4 shrink-0 opacity-60"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
      </svg>
      <span class="tabular-nums">{{ label }}</span>
    </button>

    <div
      v-if="open"
      :id="panelId"
      ref="panel"
      role="dialog"
      aria-label="Choose a date range"
      class="border-border bg-bg-secondary absolute right-0 z-[60] mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-lg border p-4 shadow-lg"
      data-test="panel"
      @keydown.esc.stop.prevent="close(true)"
    >
      <div class="flex flex-wrap gap-2" role="group" aria-label="Presets">
        <button
          v-for="p in PRESETS"
          :key="p.days"
          type="button"
          class="border-border min-h-11 rounded-md border px-3 py-1.5 text-sm md:min-h-0"
          :class="activePreset === p.days ? 'border-accent text-accent' : 'text-text-secondary'"
          :aria-pressed="activePreset === p.days"
          data-test="preset"
          @click="applyPreset(p.days)"
        >
          {{ p.label }}
        </button>
        <button
          type="button"
          class="border-border min-h-11 rounded-md border px-3 py-1.5 text-sm md:min-h-0"
          :class="custom ? 'border-accent text-accent' : 'text-text-secondary'"
          :aria-pressed="custom"
          data-test="custom"
          @click="custom = true"
        >
          Custom
        </button>
      </div>

      <div v-if="custom" class="mt-4 grid grid-cols-2 gap-3">
        <label class="text-text-secondary flex flex-col gap-1 text-xs">
          From
          <input
            v-model="draftFrom"
            type="date"
            class="border-border bg-bg text-text min-h-11 rounded-md border px-2 py-1 text-sm md:min-h-0"
            data-test="from"
            @change="commitDraft"
          />
        </label>
        <label class="text-text-secondary flex flex-col gap-1 text-xs">
          To
          <input
            v-model="draftTo"
            type="date"
            class="border-border bg-bg text-text min-h-11 rounded-md border px-2 py-1 text-sm md:min-h-0"
            data-test="to"
            @change="commitDraft"
          />
        </label>
      </div>
      <p v-if="error" class="text-red mt-3 text-xs" role="alert" data-test="error">{{ error }}</p>

      <div class="mt-4 text-right">
        <button
          type="button"
          class="text-accent min-h-11 text-sm hover:underline md:min-h-0"
          data-test="done"
          @click="close(true)"
        >
          Done
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps<{
  modelValue: { from: string; to: string }
  /** Overrides "now", mainly for tests. */
  now?: Date | string
}>()
const emit = defineEmits<{
  (e: 'update:modelValue', val: { from: string; to: string }): void
}>()

const PRESETS = [
  { days: 7, label: 'Last 7 days' },
  { days: 30, label: 'Last 30 days' },
  { days: 90, label: 'Last 90 days' },
]

const panelId = `date-range-${Math.random().toString(36).slice(2, 8)}`
const container = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()
const panel = ref<HTMLElement>()
const open = ref(false)
const custom = ref(false)
const draftFrom = ref('')
const draftTo = ref('')
const error = ref('')

const isoDay = (d: Date) => d.toISOString().slice(0, 10)
const today = () => isoDay(props.now ? new Date(props.now) : new Date())
const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return isoDay(d)
}

const fmt = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
const fmtYear = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })

/** The preset whose range ends today and spans `days`, or null. */
const activePreset = computed<number | null>(() => {
  const { from, to } = props.modelValue
  if (!from || !to || custom.value) return null
  const match = PRESETS.find((p) => to === today() && from === addDays(today(), -(p.days - 1)))
  return match ? match.days : null
})

const label = computed(() => {
  const { from, to } = props.modelValue
  if (!from || !to) return 'Date range'
  if (activePreset.value) return `Last ${activePreset.value} days`
  return `${fmt(from)} to ${fmtYear(to)}`
})

const applyPreset = (days: number) => {
  custom.value = false
  error.value = ''
  emit('update:modelValue', { from: addDays(today(), -(days - 1)), to: today() })
}

const validDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s))

/** Emits only when both ends are valid and in order, never a half-open range. */
const commitDraft = () => {
  if (!draftFrom.value || !draftTo.value) {
    error.value = ''
    return
  }
  if (!validDay(draftFrom.value) || !validDay(draftTo.value)) {
    error.value = 'Enter valid dates.'
    return
  }
  if (draftFrom.value > draftTo.value) {
    error.value = 'The start date must be on or before the end date.'
    return
  }
  error.value = ''
  emit('update:modelValue', { from: draftFrom.value, to: draftTo.value })
}

const toggle = () => (open.value ? close(true) : openPanel())

const openPanel = () => {
  draftFrom.value = props.modelValue.from
  draftTo.value = props.modelValue.to
  custom.value = !!props.modelValue.from && activePreset.value === null
  error.value = ''
  open.value = true
  nextTick(() => panel.value?.querySelector<HTMLElement>('button, input')?.focus())
}

const close = (returnFocus: boolean) => {
  open.value = false
  custom.value = false
  if (returnFocus) nextTick(() => trigger.value?.focus())
}

const onDocumentClick = (e: MouseEvent) => {
  if (open.value && !container.value?.contains(e.target as Node)) close(false)
}

onMounted(() => document.addEventListener('click', onDocumentClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocumentClick))

watch(
  () => props.modelValue,
  (v) => {
    draftFrom.value = v.from
    draftTo.value = v.to
  },
)
</script>
