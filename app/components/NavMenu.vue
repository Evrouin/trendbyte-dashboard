<template>
  <div ref="root" class="relative">
    <button
      ref="trigger"
      type="button"
      class="flex min-h-11 items-center gap-1 border-b-2 py-1 transition md:min-h-0"
      :class="
        active
          ? 'border-accent text-text'
          : 'text-text-secondary hover:text-text border-transparent'
      "
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-controls="panelId"
      data-test="menu-trigger"
      @click="onTriggerClick"
      @keydown.down.prevent="openAndFocus('first')"
      @keydown.enter.prevent="toggleFromKeyboard"
      @keydown.space.prevent="toggleFromKeyboard"
    >
      {{ label }}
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

    <div
      v-if="open"
      :id="panelId"
      role="menu"
      :aria-label="label"
      class="border-border bg-bg-secondary absolute top-full right-0 z-40 mt-2 w-48 overflow-hidden rounded-lg border py-1 shadow-lg"
      data-test="menu-panel"
      @keydown="onPanelKey"
    >
      <template v-for="item in items" :key="item.label">
        <button
          v-if="item.action"
          type="button"
          role="menuitem"
          tabindex="-1"
          class="text-text-secondary hover:bg-surface-hover hover:text-text block min-h-11 w-full px-4 py-2 text-left text-sm transition"
          @click="$emit('action', item)"
        >
          {{ item.label }}
        </button>
        <NuxtLink
          v-else
          :to="item.to"
          role="menuitem"
          tabindex="-1"
          class="block min-h-11 px-4 py-2 text-sm transition"
          :class="
            isActivePath(currentPath, item.to)
              ? 'text-accent bg-accent/10'
              : 'text-text-secondary hover:bg-surface-hover hover:text-text'
          "
          :aria-current="isActivePath(currentPath, item.to) ? 'page' : undefined"
          @click="$emit('update:open', false)"
        >
          {{ item.label }}
        </NuxtLink>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { isActivePath, type NavItem } from '../utils/navLinks'

const props = defineProps<{
  label: string
  items: NavItem[]
  open: boolean
  active: boolean
  currentPath: string
}>()

const emit = defineEmits<{
  (e: 'update:open', v: boolean): void
  (e: 'action', item: NavItem): void
}>()

const root = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()
const panelId = `nav-menu-${Math.random().toString(36).slice(2, 8)}`

const menuItems = () =>
  Array.from(root.value?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? [])

const focusItem = (i: number) => {
  const list = menuItems()
  if (!list.length) return
  list[(i + list.length) % list.length]!.focus()
}

const onTriggerClick = () => emit('update:open', !props.open)

const toggleFromKeyboard = () => {
  if (props.open) emit('update:open', false)
  else openAndFocus('first')
}

const openAndFocus = async (where: 'first' | 'last') => {
  if (!props.open) emit('update:open', true)
  await nextTick()
  focusItem(where === 'first' ? 0 : -1)
}

const onPanelKey = (e: KeyboardEvent) => {
  const list = menuItems()
  const i = list.indexOf(document.activeElement as HTMLElement)
  if (e.key === 'ArrowDown') focusItem(i + 1)
  else if (e.key === 'ArrowUp') focusItem(i - 1)
  else if (e.key === 'Home') focusItem(0)
  else if (e.key === 'End') focusItem(-1)
  else if (e.key === 'Escape') {
    emit('update:open', false)
    trigger.value?.focus()
    e.stopPropagation()
  } else if (e.key === 'Tab') emit('update:open', false)
  else return
  if (e.key !== 'Tab') e.preventDefault()
}

const onDocumentClick = (e: MouseEvent) => {
  if (props.open && !root.value?.contains(e.target as Node)) emit('update:open', false)
}

onMounted(() => document.addEventListener('click', onDocumentClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocumentClick))
</script>
