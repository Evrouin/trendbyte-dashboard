<template>
  <Transition name="notice">
    <div
      v-if="isSlow"
      class="border-border bg-bg-secondary text-text-secondary fixed bottom-24 left-1/2 z-40 flex max-w-[calc(100vw-3rem)] -translate-x-1/2 items-center gap-3 rounded-lg border px-4 py-2.5 text-sm shadow-lg sm:bottom-6"
      role="status"
      aria-live="polite"
    >
      <span
        class="border-accent h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-t-transparent"
        aria-hidden="true"
      />
      <span>Booting up the TrendByte data feed. First load can take up to 30s.</span>
    </div>
  </Transition>
</template>

<script setup lang="ts">
const { isSlow } = useApiSlow()
</script>

<style scoped>
.notice-enter-active,
.notice-leave-active {
  transition:
    opacity 0.3s ease,
    transform 0.3s ease;
}
.notice-enter-from,
.notice-leave-to {
  opacity: 0;
  transform: translate(-50%, 10px);
}
</style>
