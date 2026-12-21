<template>
  <header class="mb-8" data-test="page-header">
    <div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div class="min-w-0">
        <h1 class="text-text text-3xl font-bold tracking-tight">{{ title }}</h1>
        <p v-if="lead" class="text-text-secondary mt-2 max-w-prose text-sm leading-relaxed">
          {{ lead }}
        </p>
      </div>
      <div v-if="$slots.actions" class="flex flex-wrap items-center gap-3 text-sm md:justify-end">
        <slot name="actions" />
      </div>
    </div>
    <p v-if="$slots.meta" class="text-text-muted mt-3 text-xs tabular-nums" data-test="meta">
      <slot name="meta" />
    </p>
  </header>
</template>

<script setup lang="ts">
defineProps<{ title: string; lead?: string }>()
</script>
