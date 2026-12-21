<template>
  <button
    type="button"
    class="border-border hover:border-accent inline-flex min-h-11 items-center gap-2 rounded-md border px-3 py-1.5 text-sm transition md:min-h-0"
    :class="on ? 'text-accent' : 'text-text-secondary hover:text-text'"
    :aria-pressed="on"
    data-test="watchlist-toggle"
    @click="toggle"
  >
    {{ on ? 'On your watchlist' : 'Add to watchlist' }}
  </button>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useWatchlist } from '../composables/useWatchlist'

const props = defineProps<{ name: string }>()

const watchlist = useWatchlist()
const toast = useToast()

// The list lives in localStorage, so the server and first client render show the neutral label.
const mounted = ref(false)
onMounted(() => (mounted.value = true))
const on = computed(() => mounted.value && watchlist.has(props.name))

const toggle = () => {
  if (watchlist.has(props.name)) {
    const removed = watchlist.remove(props.name)
    if (!removed) return
    toast.showWithAction(`Removed ${removed.name}`, {
      label: 'Undo',
      handler: () => watchlist.restore(removed.name, removed.index),
    })
  } else {
    watchlist.add(props.name)
    toast.show(`Added ${props.name}`)
  }
}
</script>
