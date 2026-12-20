<template>
  <div class="bg-surface-hover animate-pulse rounded-lg" :class="[h, w]" aria-hidden="true" />
</template>

<script setup lang="ts">
defineProps<{ h?: string; w?: string }>()
</script>
