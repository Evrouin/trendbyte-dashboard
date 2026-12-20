<template>
  <div class="glass-card mx-auto max-w-md p-8 text-center">
    <p class="text-accent text-4xl font-extrabold">404</p>
    <h2 class="mt-2 text-lg font-bold">{{ title }}</h2>
    <p class="text-text-secondary mt-1 text-sm">{{ message }}</p>
    <NuxtLink
      :to="backTo"
      class="bg-accent/20 text-accent hover:bg-accent/30 mt-4 inline-block rounded-lg px-4 py-2 text-sm font-medium transition"
    >
      {{ backLabel }}
    </NuxtLink>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{ title?: string; message?: string; backTo?: string; backLabel?: string }>(),
  {
    title: 'Not found',
    message: 'We could not find what you were looking for.',
    backTo: '/',
    backLabel: 'Back to home',
  },
)
</script>
