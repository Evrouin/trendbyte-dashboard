<template>
  <div
    v-if="banner.kind !== 'none'"
    role="status"
    aria-live="polite"
    class="text-text-secondary mb-6 border-l-4 py-1 pl-4 text-sm"
    :class="banner.kind === 'stale' ? 'border-red' : 'border-yellow'"
  >
    {{ banner.message }}
  </div>
</template>

<script setup lang="ts">
import type { StatusResponse } from '~/types'
import { bannerState } from '~/utils/freshness'

const props = defineProps<{ status?: StatusResponse | null }>()

const banner = computed(() => bannerState(props.status))
</script>
