<template>
  <img
    v-if="current"
    :key="current.url"
    :src="current.url"
    :alt="name"
    :class="[sizeClass, { 'tech-icon-mono': current.mono }]"
    class="inline-block"
    loading="lazy"
    @error="onError"
  />
  <svg
    v-else
    :class="sizeClass"
    class="text-text-secondary inline-block"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width="2"
      d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
    />
  </svg>
</template>

<script setup lang="ts">
import { getTechIconSources, markIconFailed, type TechIconSource } from '~/utils/techIcons'

const props = defineProps<{
  name: string
  size?: 'sm' | 'md' | 'lg'
}>()

// Candidates are tried in order. When one fails to load, the next backup is used, and the
// generic glyph shows once none are left.
const sources = ref<TechIconSource[]>(getTechIconSources(props.name))
const current = computed(() => sources.value[0] ?? null)

const sizeClass = computed(() => {
  if (props.size === 'lg') return 'h-8 w-8'
  if (props.size === 'sm') return 'h-4 w-4'
  return 'h-5 w-5'
})

const onError = () => {
  if (current.value) markIconFailed(current.value.url)
  sources.value = sources.value.slice(1)
}

watch(
  () => props.name,
  (n) => {
    sources.value = getTechIconSources(n)
  },
)
</script>
