<template>
  <nav
    aria-label="On this page"
    class="mb-8 lg:sticky lg:top-24 lg:mb-0 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto"
    data-test="toc"
  >
    <button
      type="button"
      class="border-border text-text flex min-h-11 w-full items-center justify-between border-y text-left text-sm font-medium lg:hidden"
      :aria-expanded="open"
      :aria-controls="listId"
      data-test="toc-toggle"
      @click="open = !open"
    >
      On this page
      <svg
        class="h-3 w-3 transition"
        :class="{ 'rotate-180': open }"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
      </svg>
    </button>

    <!-- The list slides open on small screens. It is always open on large ones. -->
    <div
      class="grid transition-[grid-template-rows,visibility] duration-200 ease-out lg:visible lg:grid-rows-[1fr]"
      :class="open ? 'visible grid-rows-[1fr]' : 'invisible grid-rows-[0fr]'"
      data-test="toc-panel"
    >
      <div class="min-h-0 overflow-hidden lg:overflow-visible">
        <ul
          :id="listId"
          class="text-text-secondary flex min-h-0 flex-col pt-2 text-sm lg:gap-y-0.5 lg:pt-0"
          data-test="toc-list"
        >
          <li v-for="item in items" :key="item.id">
            <a
              :href="`#${item.id}`"
              :aria-current="activeId === item.id ? 'true' : undefined"
              class="hover:text-text flex min-h-11 items-center transition-colors lg:min-h-0 lg:border-l-2 lg:py-1 lg:pl-3"
              :class="
                activeId === item.id
                  ? 'text-text lg:border-accent font-medium'
                  : 'lg:border-transparent'
              "
              data-test="toc-link"
              @click="onLink($event, item.id)"
            >
              {{ item.title }}
            </a>
          </li>
        </ul>
      </div>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps<{ items: { id: string; title: string }[] }>()

/** A heading counts as reached once it is this far from the top, just below the fixed header. */
const REACH_OFFSET = 120

/** Matches the duration of the menu's slide in the template. */
const MENU_CLOSE_MS = 200

const listId = `toc-${Math.random().toString(36).slice(2, 8)}`
const open = ref(false)
const activeId = ref(props.items[0]?.id ?? '')

// A clicked section stays active even when the page cannot scroll far enough to put it at the
// top, which is the case for the last sections. The choice ends when the reader scrolls on
// their own, with the wheel, touch or the keyboard.
let clicked: string | null = null
const release = () => {
  clicked = null
}

const update = () => {
  if (!props.items.length) return
  if (clicked) {
    activeId.value = clicked
    return
  }

  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
  if (atBottom) {
    activeId.value = props.items[props.items.length - 1]!.id
    return
  }

  let current = props.items[0]!.id
  for (const item of props.items) {
    const el = document.getElementById(item.id)
    if (el && el.getBoundingClientRect().top <= REACH_OFFSET) current = item.id
  }
  activeId.value = current
}

const reducedMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const onLink = (event: MouseEvent, id: string) => {
  clicked = id
  activeId.value = id
  const el = document.getElementById(id)
  if (!el) return
  event.preventDefault()

  // A menu that is open pushes the article down. Measuring before it closes would overshoot, so
  // the scroll starts once the menu has finished closing.
  const wasOpen = open.value
  open.value = false
  const reduced = reducedMotion()
  const go = () => {
    // The heading's scroll margin keeps it clear of the header.
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
    history.replaceState(history.state, '', `#${id}`)
  }
  if (wasOpen) setTimeout(go, reduced ? 30 : MENU_CLOSE_MS + 20)
  else go()
}

let frame = 0
const onScroll = () => {
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    update()
  })
}

onMounted(() => {
  update()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })
  for (const type of ['wheel', 'touchmove', 'keydown'] as const)
    window.addEventListener(type, release, { passive: true })
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  for (const type of ['wheel', 'touchmove', 'keydown'] as const)
    window.removeEventListener(type, release)
  if (frame) cancelAnimationFrame(frame)
})
</script>
