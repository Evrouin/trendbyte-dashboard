<template>
  <div class="border-border border-y px-4 py-8 text-center" role="alert">
    <p class="text-text font-medium">{{ info?.title ?? message }}</p>
    <p v-if="info" class="text-text-secondary mt-1 text-sm">{{ error?.message }}</p>
    <p v-if="info?.help" class="text-text-muted mx-auto mt-2 max-w-md text-xs">{{ info.help }}</p>
    <button
      v-if="retry"
      class="text-accent mt-3 min-h-11 text-sm hover:underline md:min-h-0"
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
