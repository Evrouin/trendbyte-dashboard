<template>
  <div
    class="border-border flex animate-pulse items-end gap-3 border-y p-4"
    :style="{ height: height }"
    aria-hidden="true"
  >
    <div
      v-for="(bar, i) in bars"
      :key="i"
      class="bg-surface-hover flex-1 rounded-t"
      :style="{ height: `${bar}%` }"
    />
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ height?: string }>(), { height: '300px' })
const bars = [45, 70, 55, 85, 60, 40, 75, 50]
</script>
