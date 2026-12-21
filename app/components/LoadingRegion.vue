<template>
  <div class="relative" :aria-busy="loading || refreshing">
    <div
      v-if="refreshing"
      class="progress-bar absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden rounded-full"
      aria-hidden="true"
    />

    <template v-if="loading">
      <span class="sr-only" role="status">Loading</span>
      <slot name="skeleton" />
    </template>

    <ErrorState
      v-else-if="error && empty"
      :error="error"
      :message="error.message"
      :retry="error.retryable || retryAlways"
      @retry="$emit('retry')"
    />

    <template v-else-if="empty">
      <slot name="empty">
        <div class="border-border text-text-muted border-y px-4 py-8 text-center text-sm">
          {{ emptyMessage }}
        </div>
      </slot>
    </template>

    <div v-else>
      <p
        v-if="error"
        class="text-text-secondary mb-3 flex items-center justify-between gap-3 text-sm"
        role="alert"
      >
        <span>Could not refresh. Showing the last loaded data.</span>
        <button class="text-accent min-h-11 hover:underline md:min-h-0" @click="$emit('retry')">
          Try again
        </button>
      </p>
      <div class="transition-opacity" :class="refreshing ? 'opacity-60' : ''">
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ApiError } from '~/utils/apiError'

withDefaults(
  defineProps<{
    /** No data and no error yet. */
    loading: boolean
    /** Refetching while data is already on screen. */
    refreshing?: boolean
    error?: ApiError | null
    /** Loaded data has nothing to show. */
    empty?: boolean
    emptyMessage?: string
    /** Show the retry button even for errors that are not normally retryable. */
    retryAlways?: boolean
  }>(),
  {
    refreshing: false,
    error: null,
    empty: false,
    emptyMessage: 'Nothing to show yet.',
    retryAlways: true,
  },
)

defineEmits<{ retry: [] }>()
</script>
