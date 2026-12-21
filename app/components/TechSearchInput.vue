<template>
  <div class="relative">
    <input
      :value="modelValue"
      type="text"
      role="combobox"
      autocomplete="off"
      aria-autocomplete="list"
      :aria-label="label"
      :aria-expanded="open"
      :aria-controls="listId"
      :aria-activedescendant="active >= 0 ? `${listId}-${active}` : undefined"
      :placeholder="placeholder"
      class="border-border bg-surface text-text focus:border-accent w-full rounded-lg border px-4 py-2 text-sm outline-none"
      @input="onInput"
      @focus="show = true"
      @blur="show = false"
      @keydown="onKeydown"
    />
    <ul
      v-if="open"
      :id="listId"
      role="listbox"
      :aria-label="`${label} suggestions`"
      class="border-border bg-bg-secondary absolute z-10 mt-2 max-h-60 w-full overflow-y-auto rounded-lg border shadow-lg"
    >
      <li
        v-for="(s, i) in suggestions"
        :id="`${listId}-${i}`"
        :key="s"
        role="option"
        :aria-selected="i === active"
        class="flex cursor-pointer items-center gap-2 px-4 py-2.5 text-left text-sm transition"
        :class="
          i === active
            ? 'bg-surface-hover text-text'
            : 'text-text-secondary hover:bg-surface-hover hover:text-text'
        "
        @mousedown.prevent="choose(s)"
        @mousemove="active = i"
      >
        <TechIcon :name="s" size="sm" /> {{ s }}
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  modelValue: string
  suggestions: string[]
  label: string
  placeholder?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  select: [name: string]
  /** Enter was pressed with no suggestion to pick. */
  submit: [query: string]
}>()

const listId = useId()
const show = ref(false)
const active = ref(-1)
const open = computed(() => show.value && props.suggestions.length > 0)

watch(
  () => props.suggestions,
  () => (active.value = -1),
)

const onInput = (e: Event) => {
  show.value = true
  emit('update:modelValue', (e.target as HTMLInputElement).value)
}

const choose = (name: string) => {
  show.value = false
  active.value = -1
  emit('select', name)
}

const onKeydown = (e: KeyboardEvent) => {
  const count = props.suggestions.length
  if (e.key === 'ArrowDown' && count) {
    e.preventDefault()
    show.value = true
    active.value = (active.value + 1) % count
  } else if (e.key === 'ArrowUp' && count) {
    e.preventDefault()
    show.value = true
    active.value = active.value <= 0 ? count - 1 : active.value - 1
  } else if (e.key === 'Enter') {
    e.preventDefault()
    const pick = props.suggestions[active.value] ?? props.suggestions[0]
    if (pick && open.value) choose(pick)
    else if (props.modelValue.trim()) emit('submit', props.modelValue.trim())
  } else if (e.key === 'Escape' && open.value) {
    e.preventDefault()
    show.value = false
  }
}
</script>
