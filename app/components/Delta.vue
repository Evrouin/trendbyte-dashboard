<template>
  <span
    class="inline-flex items-baseline gap-1 tabular-nums"
    :class="{
      'text-success': direction === 'up',
      'text-red': direction === 'down',
      'text-text-secondary': direction === 'flat' || direction === 'none',
    }"
    data-test="delta"
  >
    <template v-if="direction === 'none'">n/a</template>
    <template v-else>
      <span aria-hidden="true">{{
        direction === 'up' ? '↑' : direction === 'down' ? '↓' : ''
      }}</span>
      <span aria-hidden="true">{{ direction === 'up' && !clamped ? '+' : '' }}{{ text }}</span>
      <span class="sr-only">{{ spoken }}</span>
    </template>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { deltaDirection, formatDeltaText } from '../utils/deltaText'

const props = withDefaults(
  defineProps<{ value: number | null | undefined; suffix?: string; digits?: number }>(),
  { suffix: '%', digits: 1 },
)

const direction = computed(() => deltaDirection(props.value))
const text = computed(() => formatDeltaText(props.value, props.suffix, props.digits))
const clamped = computed(() => text.value.endsWith('+'))
const spoken = computed(() => {
  if (direction.value === 'flat') return 'no change'
  const unit = props.suffix === '%' ? ' percent' : props.suffix ? ` ${props.suffix}` : ''
  const body = formatDeltaText(Math.abs(props.value as number), '', props.digits).replace(/\+$/, '')
  const more = clamped.value ? ' or more' : ''
  return `${direction.value} ${body}${unit}${more}`
})
</script>
