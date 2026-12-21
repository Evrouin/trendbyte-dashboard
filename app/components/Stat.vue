<template>
  <div class="flex min-w-0 flex-col gap-0.5" data-test="stat">
    <dt class="text-text-muted text-sm">{{ label }}</dt>
    <dd class="text-text m-0 text-2xl font-semibold tracking-tight tabular-nums">
      <template v-if="empty && !$slots.delta">n/a</template>
      <template v-else-if="!empty">{{ value }}</template>
      <span v-if="unit && !empty" class="text-text-secondary ml-1 text-sm font-normal">{{
        unit
      }}</span>
      <span v-if="$slots.delta" :class="empty ? '' : 'ml-2 text-sm font-normal'"
        ><slot name="delta"
      /></span>
    </dd>
    <dd v-if="caption" class="text-text-muted m-0 text-xs">{{ caption }}</dd>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  label: string
  value: string | number | null | undefined
  unit?: string
  caption?: string
}>()

const empty = computed(
  () => props.value === null || props.value === undefined || props.value === '',
)
</script>
