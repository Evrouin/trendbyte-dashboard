<template>
  <div
    class="border-border text-text-secondary border-y px-4 py-8 text-center"
    :role="role"
    data-test="empty-state"
  >
    <p class="text-text text-sm font-medium">{{ title }}</p>
    <p v-if="description" class="text-text-muted mx-auto mt-1 max-w-prose text-sm">
      {{ description }}
    </p>
    <div v-if="$slots.actions" class="mt-3 flex flex-wrap justify-center gap-4 text-sm">
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ title: string; description?: string; role?: 'status' | 'alert' }>()
</script>
