<template>
  <div class="flex min-h-[60vh] items-center justify-center px-4 py-10">
    <div class="glass-card w-full max-w-lg p-8 text-center" role="alert">
      <p class="text-accent text-6xl font-extrabold tracking-tight">{{ info.code }}</p>
      <h1 class="mt-3 text-2xl font-bold">{{ info.title }}</h1>
      <p class="text-text-secondary mt-2">{{ info.message }}</p>
      <p v-if="info.help" class="text-text-muted mx-auto mt-3 max-w-sm text-xs">{{ info.help }}</p>
      <p
        v-if="detail"
        class="bg-surface-hover text-text-muted mt-4 overflow-x-auto rounded-lg px-3 py-2 text-left font-mono text-xs"
      >
        {{ detail }}
      </p>

      <div class="mt-6">
        <button
          v-if="info.action !== 'home'"
          class="bg-accent/20 text-accent hover:bg-accent/30 rounded-lg px-5 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="remaining > 0"
          @click="$emit('retry')"
        >
          {{ remaining > 0 ? `${info.actionLabel} in ${remaining}s` : info.actionLabel }}
        </button>
        <button
          v-else
          class="bg-accent/20 text-accent hover:bg-accent/30 rounded-lg px-5 py-2.5 text-sm font-medium transition"
          @click="$emit('home')"
        >
          {{ info.actionLabel }}
        </button>
      </div>

      <nav
        v-if="info.suggestions || info.action !== 'home'"
        class="mt-6"
        aria-label="Main sections"
      >
        <p class="text-text-muted mb-2 text-xs">
          {{ info.suggestions ? 'Maybe you were looking for' : 'Or go to' }}
        </p>
        <div class="flex flex-wrap justify-center gap-2">
          <NuxtLink
            v-for="link in links"
            :key="link.to"
            :to="link.to"
            class="border-border text-text-secondary hover:border-accent hover:text-accent rounded-full border px-3 py-1 text-xs transition"
            @click="$emit('home', link.to)"
          >
            {{ link.label }}
          </NuxtLink>
        </div>
      </nav>
    </div>
  </div>
</template>

<script setup lang="ts">
import { describeError, type ErrorInput } from '~/utils/errorPage'

const props = defineProps<{ error: ErrorInput }>()

defineEmits<{ retry: []; home: [to?: string] }>()

const info = computed(() => describeError(props.error))

const links = [
  { to: '/', label: 'Overview' },
  { to: '/news', label: 'News' },
  { to: '/trends', label: 'Trends' },
  { to: '/predictions', label: 'Predictions' },
  { to: '/categories', label: 'Categories' },
  { to: '/tools/lookup', label: 'Tech Lookup' },
]

// Technical detail is only shown while developing.
const detail = computed(() => (import.meta.dev ? props.error.message : null))

const remaining = ref(info.value.action === 'wait' ? (info.value.waitSeconds ?? 0) : 0)
let timer: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  if (remaining.value > 0) {
    timer = setInterval(() => {
      remaining.value = Math.max(0, remaining.value - 1)
      if (remaining.value === 0) clearInterval(timer)
    }, 1000)
  }
})

onBeforeUnmount(() => clearInterval(timer))
</script>
