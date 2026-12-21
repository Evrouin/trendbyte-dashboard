<template>
  <div
    v-if="banner.kind !== 'none'"
    role="status"
    aria-live="polite"
    class="glass-card text-text-secondary mb-4 flex items-start gap-3 border px-4 py-3 text-sm"
    :class="banner.kind === 'stale' ? 'border-red/40' : 'border-yellow/40'"
  >
    <span
      class="mt-1.5 h-2 w-2 shrink-0 rounded-full"
      :class="banner.kind === 'stale' ? 'bg-red' : 'bg-yellow'"
      aria-hidden="true"
    />
    <span>{{ banner.message }}</span>
  </div>
</template>

<script setup lang="ts">
import type { StatusResponse } from '~/types'
import { bannerState } from '~/utils/freshness'

const props = defineProps<{ status?: StatusResponse | null }>()

const banner = computed(() => bannerState(props.status))
</script>
