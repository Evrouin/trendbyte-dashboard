<template>
  <section :id="id" class="doc-section scroll-mt-24">
    <header class="border-border mb-5 flex items-baseline gap-3 border-b pb-2">
      <span v-if="number" class="text-accent font-mono text-sm tabular-nums">{{ number }}</span>
      <h2 class="text-text text-xl font-bold tracking-tight">{{ title }}</h2>
    </header>
    <p v-if="lead" class="text-text-secondary mb-5 max-w-prose text-sm leading-relaxed">
      {{ lead }}
    </p>
    <slot />
  </section>
</template>

<script setup lang="ts">
defineProps<{
  /** Anchor id, for example `score`. */
  id: string
  title: string
  /** Section number shown before the title, for example `1`. */
  number?: string | number
  /** Optional short intro line under the heading. */
  lead?: string
}>()
</script>
