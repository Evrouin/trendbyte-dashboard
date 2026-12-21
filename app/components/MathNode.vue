<script lang="ts">
import { defineComponent, h, type PropType, type VNode } from 'vue'
import type { MathNode } from '../utils/formulaMath'

const OPERATORS: Record<string, string> = { '+': '+', '-': '\u2212', '*': '\u00d7' }

function hasFraction(node: MathNode): boolean {
  switch (node.kind) {
    case 'binary':
      return node.op === '/' || hasFraction(node.left) || hasFraction(node.right)
    case 'neg':
      return hasFraction(node.arg)
    case 'group':
      return hasFraction(node.expr)
    case 'call':
      return node.args.some(hasFraction)
    default:
      return false
  }
}

function isDivision(node: MathNode): boolean {
  return node.kind === 'binary' && node.op === '/'
}

/** Drops redundant outer parentheses, which a fraction makes unnecessary. */
function unwrap(node: MathNode): MathNode {
  let n = node
  while (n.kind === 'group') n = n.expr
  return n
}

function render(node: MathNode, bare = false): VNode | string {
  switch (node.kind) {
    case 'num':
      return h('span', { class: 'mm-num' }, node.value)
    case 'ident':
      return h('span', { class: node.name.length === 1 ? 'mm-var' : 'mm-word' }, node.name)
    case 'neg':
      return h('span', { class: 'mm-neg' }, ['\u2212', render(node.arg)])
    case 'group': {
      if (bare && isDivision(node.expr)) return render(node.expr, true)
      const tall = hasFraction(node.expr)
      return h('span', { class: ['mm-group', tall && 'mm-tall'] }, [
        h('span', { class: 'mm-paren' }, '('),
        render(node.expr, true),
        h('span', { class: 'mm-paren' }, ')'),
      ])
    }
    case 'call': {
      const m = /^([A-Za-z]+)(\d+)$/.exec(node.name)
      const name = m
        ? h('span', { class: 'mm-fn' }, [m[1], h('sub', { class: 'mm-sub' }, m[2])])
        : h('span', { class: 'mm-fn' }, node.name)
      const args: (VNode | string)[] = []
      node.args.forEach((a, i) => {
        if (i > 0) args.push(h('span', { class: 'mm-comma' }, ', '))
        args.push(render(a, true))
      })
      const tall = node.args.some(hasFraction)
      return h('span', { class: 'mm-call' }, [
        name,
        h('span', { class: ['mm-paren', tall && 'mm-tall-paren'] }, '('),
        ...args,
        h('span', { class: ['mm-paren', tall && 'mm-tall-paren'] }, ')'),
      ])
    }
    case 'binary': {
      if (node.op === '/') {
        return h('span', { class: 'mm-frac' }, [
          h('span', { class: 'mm-num-part' }, [render(unwrap(node.left), true)]),
          h('span', { class: 'mm-den-part' }, [render(unwrap(node.right), true)]),
        ])
      }
      return h('span', { class: 'mm-bin' }, [
        render(node.left),
        h('span', { class: 'mm-op' }, OPERATORS[node.op]),
        render(node.right),
      ])
    }
  }
}

export default defineComponent({
  name: 'MathNode',
  props: {
    node: { type: Object as PropType<MathNode>, required: true },
    /** Top level of an equation side: parentheses around a lone fraction are dropped. */
    bare: { type: Boolean, default: false },
  },
  setup(props) {
    return () => h('span', { class: 'mm-root' }, [render(props.node, props.bare)])
  },
})
</script>

<style scoped>
.mm-root {
  font-family: 'STIX Two Math', 'Latin Modern Math', 'Cambria Math', 'Times New Roman', serif;
  font-size: 1.15em;
  color: var(--color-text);
  white-space: nowrap;
}
.mm-root :deep(span) {
  white-space: nowrap;
}
.mm-root :deep(.mm-var) {
  font-style: italic;
}
.mm-root :deep(.mm-word),
.mm-root :deep(.mm-fn) {
  font-style: normal;
}
.mm-root :deep(.mm-fn) {
  margin-right: 0.1em;
}
.mm-root :deep(.mm-sub) {
  font-size: 0.7em;
  line-height: 0;
  vertical-align: sub;
}
.mm-root :deep(.mm-op) {
  margin: 0 0.28em;
}
.mm-root :deep(.mm-frac) {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  vertical-align: middle;
  margin: 0 0.15em;
  text-align: center;
}
.mm-root :deep(.mm-num-part) {
  padding: 0 0.3em 0.1em;
}
.mm-root :deep(.mm-den-part) {
  padding: 0.1em 0.3em 0;
  border-top: 1px solid var(--color-text);
}
.mm-root :deep(.mm-tall .mm-paren),
.mm-root :deep(.mm-tall-paren) {
  font-size: 1.6em;
  line-height: 1;
  vertical-align: middle;
  font-weight: 200;
}
</style>
