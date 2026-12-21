<template>
  <div class="formula-view space-y-4" data-test="formula-view">
    <template v-for="(item, i) in items" :key="i">
      <p
        v-if="item.block.type === 'prose'"
        class="text-text-secondary max-w-prose text-sm leading-relaxed"
        data-test="formula-prose"
      >
        {{ item.block.text }}
      </p>
      <figure v-else class="m-0" data-test="formula-equation">
        <div class="eq-row">
          <div
            class="eq-body overflow-x-auto py-2"
            role="math"
            :aria-label="item.block.source"
            tabindex="0"
          >
            <span v-if="item.block.ast" class="eq-math">
              <MathNode :node="eqLhs(item.block.lhs)" />
              <span class="eq-equals">=</span>
              <MathNode :node="item.block.ast" bare />
            </span>
            <pre
              v-else
              class="eq-raw text-text-secondary m-0 font-mono text-sm"
              data-test="formula-raw"
              >{{ item.block.source }}</pre
            >
          </div>
          <span class="eq-number text-text-muted font-mono text-sm tabular-nums">
            ({{ item.number }})
          </span>
        </div>
        <figcaption v-if="item.block.note" class="text-text-muted mt-1 pb-2 pl-2 text-xs">
          {{ item.block.note }}
        </figcaption>
      </figure>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import MathNode from './MathNode.vue'
import { parseFormulaText, type FormulaBlock, type MathNode as MathAst } from '../utils/formulaMath'

const props = defineProps<{
  /** Formula prose from the API (`score.formula`). */
  text: string
}>()

const items = computed(() => {
  let n = 0
  return parseFormulaText(props.text).map((block: FormulaBlock) => ({
    block,
    number: block.type === 'equation' ? ++n : 0,
  }))
})

const eqLhs = (name: string): MathAst => ({ kind: 'ident', name })
</script>

<style scoped>
.eq-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  border-bottom: 1px solid transparent;
}
.eq-body {
  flex: 1 1 auto;
  min-width: 0;
  padding-left: 1.5rem;
}
.eq-number {
  flex: none;
  color: var(--color-text-muted);
}
.eq-math {
  display: inline-flex;
  align-items: center;
  gap: 0.4em;
  white-space: nowrap;
}
.eq-equals {
  font-family: 'STIX Two Math', 'Latin Modern Math', 'Cambria Math', 'Times New Roman', serif;
  font-size: 1.15em;
  color: var(--color-text);
}
.eq-raw {
  white-space: pre;
  border-left: 2px solid var(--color-border);
  padding-left: 0.75rem;
}
</style>
