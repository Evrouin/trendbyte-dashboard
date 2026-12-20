<template>
  <div class="glass-card p-6 text-center" role="alert">
    <p class="text-warning font-semibold">{{ info?.title ?? message }}</p>
    <p v-if="info" class="text-text-secondary mt-1 text-sm">{{ error?.message }}</p>
    <p v-if="info?.help" class="text-text-muted mx-auto mt-2 max-w-md text-xs">{{ info.help }}</p>
    <button
      v-if="retry"
      class="bg-accent/20 text-accent hover:bg-accent/30 mt-3 rounded-lg px-4 py-2 text-sm font-medium transition"
      @click="$emit('retry')"
    >
      Try again
    </button>
  </div>
</template>

<script setup lang="ts">
import type { ApiError } from '~/utils/apiError'
import { describeError } from '~/utils/errorPage'

const props = defineProps<{
  message?: string
  error?: ApiError | null
  retry?: boolean
}>()

defineEmits<{
  retry: []
}>()

const info = computed(() =>
  props.error
    ? describeError({
        statusCode: props.error.status,
        kind: props.error.kind,
        retryAfter: props.error.retryAfter,
      })
    : null,
)
</script>
