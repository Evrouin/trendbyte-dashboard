<template>
  <div class="border-border animate-pulse border-y" :class="padding" aria-hidden="true">
    <div class="bg-surface-hover mb-2 h-3 w-20 rounded" />
    <div class="bg-surface-hover h-5 w-28 rounded" :class="lines > 2 ? 'mb-1' : ''" />
    <div v-if="lines > 2" class="bg-surface-hover mt-2 h-3 w-24 rounded" />
    <div
      v-for="n in Math.max(0, lines - 3)"
      :key="n"
      class="bg-surface-hover mt-2 h-3 w-2/3 rounded"
    />
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ lines?: number; padding?: string }>(), {
  lines: 3,
  padding: 'p-4',
})
</script>
