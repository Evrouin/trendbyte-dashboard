<template>
  <Transition name="toast">
    <div
      v-if="message"
      :role="variant === 'error' ? 'alert' : 'status'"
      :aria-live="variant === 'error' ? 'assertive' : 'polite'"
      class="bg-bg-secondary text-text fixed right-6 bottom-6 z-50 flex items-center gap-4 rounded-lg border px-4 py-2.5 text-sm shadow-lg"
      :class="variant === 'error' ? 'border-red/50' : 'border-accent/30'"
    >
      <span>{{ message }}</span>
      <button
        v-if="action"
        type="button"
        class="text-accent min-h-11 font-medium hover:underline md:min-h-0"
        data-test="toast-action"
        @click="runAction"
      >
        {{ action.label }}
      </button>
    </div>
  </Transition>
</template>

<script setup lang="ts">
const { message, variant, action, dismiss } = useToast()

const runAction = () => {
  const handler = action.value?.handler
  dismiss()
  handler?.()
}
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
