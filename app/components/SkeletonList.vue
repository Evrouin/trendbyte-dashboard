<template>
  <div class="flex flex-col gap-3" aria-hidden="true">
    <div
      v-for="n in rows"
      :key="n"
      class="border-border-subtle flex animate-pulse items-center gap-3 border-b py-3"
    >
      <div class="bg-surface-hover h-8 w-8 shrink-0 rounded-full" />
      <div class="min-w-0 flex-1">
        <div class="bg-surface-hover mb-2 h-4 w-3/4 rounded" />
        <div class="bg-surface-hover h-3 w-1/3 rounded" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ rows?: number }>(), { rows: 5 })
</script>
