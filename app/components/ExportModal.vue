<template>
  <Teleport to="body">
    <div
      v-if="modelValue"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      @click.self="close"
    >
      <div
        ref="dialogRef"
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-title"
        tabindex="-1"
        class="border-border bg-bg w-full max-w-lg rounded-xl border p-8 shadow-2xl outline-none"
      >
        <div class="mb-6 flex items-center justify-between">
          <h2 id="export-title" class="text-xl font-extrabold">Export Trends</h2>
          <button
            class="text-text-muted hover:text-text transition"
            aria-label="Close export dialog"
            @click="close"
          >
            <svg
              class="h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div class="mb-5" role="group" aria-labelledby="export-range">
          <p id="export-range" class="text-text-secondary mb-2 block text-sm font-medium">
            Date Range
          </p>
          <DateRangePicker v-model="dateRange" />
        </div>

        <div class="mb-5">
          <p id="export-type" class="text-text-secondary mb-2 block text-sm font-medium">
            Data Type
          </p>
          <div class="flex gap-2" role="group" aria-labelledby="export-type">
            <button
              v-for="t in dataTypes"
              :key="t"
              class="rounded-lg border px-4 py-2 text-sm font-medium transition"
              :class="
                dataType === t
                  ? 'border-accent bg-accent/20 text-accent'
                  : 'border-border text-text-secondary hover:border-accent hover:text-accent'
              "
              :aria-pressed="dataType === t"
              @click="dataType = t"
            >
              {{ t }}
            </button>
          </div>
        </div>

        <div class="mb-8">
          <p id="export-format" class="text-text-secondary mb-2 block text-sm font-medium">
            Format
          </p>
          <div class="flex gap-2" role="group" aria-labelledby="export-format">
            <button
              v-for="f in formats"
              :key="f"
              class="rounded-lg border px-4 py-2 text-sm font-medium transition"
              :class="
                format === f
                  ? 'border-accent bg-accent/20 text-accent'
                  : 'border-border text-text-secondary hover:border-accent hover:text-accent'
              "
              :aria-pressed="format === f"
              @click="format = f"
            >
              {{ f }}
            </button>
          </div>
        </div>

        <p v-if="errorMessage" class="text-warning mb-3 text-sm" role="alert">
          {{ errorMessage }}
        </p>

        <button
          class="bg-accent flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          :disabled="downloading"
          @click="download"
        >
          <span
            v-if="downloading"
            class="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
            aria-hidden="true"
          />
          {{ downloading ? 'Preparing...' : `Download ${dataType} as ${format}` }}
        </button>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ (e: 'update:modelValue', val: boolean): void }>()

const config = useRuntimeConfig()
const baseUrl = config.public.apiUrl

const today = new Date()
const thirtyDaysAgo = new Date(today.getTime() - 30 * 86400000)
const toDateStr = (d: Date) => d.toISOString().slice(0, 10)
const dateRange = ref({ from: toDateStr(thirtyDaysAgo), to: toDateStr(today) })
const dataTypes = ['Trends', 'Mentions', 'Predictions'] as const
const formats = ['CSV', 'JSON'] as const
const dataType = ref<(typeof dataTypes)[number]>('Trends')
const format = ref<(typeof formats)[number]>('CSV')

const endpointMap: Record<string, string> = {
  Trends: '/api/trends',
  Mentions: '/api/news',
  Predictions: '/api/predictions',
}

const dialogRef = ref<HTMLElement | null>(null)
const open = computed(() => props.modelValue)
const downloading = ref(false)
const errorMessage = ref('')

const close = () => emit('update:modelValue', false)
useFocusTrap(dialogRef, open, close)

watch(open, (isOpen) => {
  if (isOpen) errorMessage.value = ''
})

const download = async () => {
  errorMessage.value = ''
  downloading.value = true
  try {
    await runDownload()
  } catch (err) {
    errorMessage.value = normalizeApiError(err).message
  } finally {
    downloading.value = false
  }
}

const runDownload = async () => {
  const params: Record<string, string> = {}
  if (dateRange.value.from) params.from_date = dateRange.value.from
  if (dateRange.value.to) params.to_date = dateRange.value.to

  const data = await fetchWithHmac<Record<string, unknown>>(
    `${baseUrl}${endpointMap[dataType.value]}`,
    { params },
  )

  let content: string
  let mime: string
  const ext = format.value.toLowerCase()

  if (format.value === 'JSON') {
    content = JSON.stringify(data, null, 2)
    mime = 'application/json'
  } else {
    const items = (data.trends || data.news || data.predictions || []) as Record<string, unknown>[]
    if (!items.length) {
      errorMessage.value = 'No data to export for this date range.'
      return
    }
    const keys = Object.keys(items[0]!)
    const rows = items.map((item) => keys.map((k) => JSON.stringify(item[k] ?? '')).join(','))
    content = [keys.join(','), ...rows].join('\n')
    mime = 'text/csv'
  }

  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `trendbyte-${dataType.value.toLowerCase()}.${ext}`
  a.click()
  URL.revokeObjectURL(url)
  close()
}
</script>
