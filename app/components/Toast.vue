<template>
  <Transition name="toast">
    <div
      v-if="message"
      :role="variant === 'error' ? 'alert' : 'status'"
      :aria-live="variant === 'error' ? 'assertive' : 'polite'"
      class="bg-bg-secondary text-text fixed right-6 bottom-6 z-50 rounded-lg border px-4 py-2.5 text-sm shadow-lg"
      :class="variant === 'error' ? 'border-red/50' : 'border-accent/30'"
    >
      {{ message }}
    </div>
  </Transition>
</template>

<script setup lang="ts">
const { message, variant } = useToast()
</script>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(10px);
}
</style>
