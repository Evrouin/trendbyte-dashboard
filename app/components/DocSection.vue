<template>
  <section :id="id" class="doc-section scroll-mt-24">
    <header class="border-border mb-5 flex items-baseline gap-3 border-b pb-2">
      <span v-if="number" class="text-accent font-mono text-sm tabular-nums">{{ number }}</span>
      <component
        :is="level"
        class="text-text tracking-tight"
        :class="level === 'h3' ? 'text-base font-semibold' : 'text-xl font-bold'"
      >
        {{ title }}
      </component>
      <div v-if="$slots.actions" class="ml-auto text-sm"><slot name="actions" /></div>
    </header>
    <p v-if="lead" class="text-text-secondary mb-5 max-w-prose text-sm leading-relaxed">
      {{ lead }}
    </p>
    <slot />
  </section>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    /** Anchor id, for example `score`. */
    id: string
    title: string
    /** Section number shown before the title, for example `1`. */
    number?: string | number
    /** Optional short intro line under the heading. */
    lead?: string
    /** Heading tag. Use h3 for a section nested inside another section. */
    level?: 'h2' | 'h3'
  }>(),
  { level: 'h2' },
)
</script>
