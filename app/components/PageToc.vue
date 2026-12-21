<template>
  <nav aria-label="On this page" class="mb-8 lg:mb-0">
    <ul
      class="text-text-secondary flex flex-wrap gap-x-4 gap-y-1 text-sm lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:flex-col lg:gap-y-0.5 lg:overflow-y-auto"
    >
      <li v-for="item in items" :key="item.id">
        <a
          :href="`#${item.id}`"
          :aria-current="activeId === item.id ? 'true' : undefined"
          class="hover:text-text flex min-h-11 items-center lg:min-h-0 lg:border-l-2 lg:py-1 lg:pl-3"
          :class="
            activeId === item.id
              ? 'text-text lg:border-accent font-medium'
              : 'lg:border-transparent'
          "
          data-test="toc-link"
        >
          {{ item.title }}
        </a>
      </li>
    </ul>
  </nav>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps<{ items: { id: string; title: string }[] }>()

const activeId = ref(props.items[0]?.id ?? '')
let observer: IntersectionObserver | null = null

onMounted(() => {
  if (typeof IntersectionObserver === 'undefined') return
  const visible = new Set<string>()
  observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target.id)
        else visible.delete(e.target.id)
      }
      // The first listed section on screen is the current one.
      const first = props.items.find((i) => visible.has(i.id))
      if (first) activeId.value = first.id
    },
    { rootMargin: '-80px 0px -60% 0px' },
  )
  for (const item of props.items) {
    const el = document.getElementById(item.id)
    if (el) observer.observe(el)
  }
})
onBeforeUnmount(() => observer?.disconnect())
</script>
