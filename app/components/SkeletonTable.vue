<template>
  <div class="border-border animate-pulse overflow-hidden border-y" aria-hidden="true">
    <div class="border-border flex gap-4 border-b px-5 py-3">
      <div v-for="c in cols" :key="c" class="bg-surface-hover h-3 flex-1 rounded" />
    </div>
    <div
      v-for="r in rows"
      :key="r"
      class="border-border-subtle flex items-center gap-4 border-b px-5 py-4 last:border-0"
    >
      <div v-for="c in cols" :key="c" class="bg-surface-hover h-4 flex-1 rounded" />
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ rows?: number; cols?: number }>(), { rows: 5, cols: 5 })
</script>
