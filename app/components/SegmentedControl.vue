<template>
  <div role="group" :aria-label="groupLabel" class="border-border inline-flex rounded-md border">
    <button
      v-for="o in options"
      :key="o.value"
      type="button"
      class="min-h-11 px-3 py-1.5 text-sm transition first:rounded-l-md last:rounded-r-md md:min-h-0"
      :class="
        o.value === modelValue
          ? 'bg-surface-hover text-text font-medium'
          : 'text-text-secondary hover:text-text'
      "
      :aria-pressed="o.value === modelValue"
      data-test="segment"
      @click="$emit('update:modelValue', o.value)"
    >
      {{ o.label }}
    </button>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  options: { value: string; label: string }[]
  modelValue: string
  groupLabel: string
}>()
defineEmits<{ (e: 'update:modelValue', v: string): void }>()
</script>
