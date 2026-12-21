<template>
  <div class="relative overflow-x-auto" :class="{ 'doc-table-scroll': stickyHeader }">
    <table
      class="doc-table"
      :class="{ 'doc-table-sticky': stickyHeader, 'doc-table-dense': dense }"
      :aria-label="ariaLabel"
    >
      <caption v-if="caption">
        {{
          caption
        }}
      </caption>
      <thead>
        <tr>
          <template v-for="col in columns" :key="col.key">
            <SortableHeader
              v-if="col.sortable"
              :label="col.label"
              :numeric="col.numeric"
              :direction="sort === col.key ? (dir ?? 'desc') : null"
              :class="[hideClass(col), col.class]"
              @toggle="toggle(col)"
            />
            <th v-else scope="col" :class="[{ num: col.numeric }, hideClass(col), col.class]">
              {{ col.label }}
            </th>
          </template>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, i) in rows" :key="keyOf(row, i)" data-test="row">
          <td
            v-for="col in columns"
            :key="col.key"
            :class="[{ num: col.numeric }, hideClass(col), col.class]"
          >
            <slot :name="`cell-${col.key}`" :row="row" :value="row[col.key]">
              {{ display(row[col.key]) }}
            </slot>
          </td>
        </tr>
      </tbody>
    </table>
    <slot v-if="!rows.length" name="empty" />
  </div>
</template>

<script setup lang="ts">
import SortableHeader from './SortableHeader.vue'

export interface DataTableColumn {
  key: string
  label: string
  numeric?: boolean
  sortable?: boolean
  class?: string
  /** Hide this column below the given breakpoint. */
  hideBelow?: 'sm' | 'md' | 'lg'
}

const props = defineProps<{
  columns: DataTableColumn[]
  rows: Record<string, unknown>[]
  rowKey: string | ((row: Record<string, unknown>) => string)
  caption?: string
  sort?: string
  dir?: 'asc' | 'desc'
  stickyHeader?: boolean
  dense?: boolean
  ariaLabel?: string
}>()

const emit = defineEmits<{
  (e: 'update:sort', v: string): void
  (e: 'update:dir', v: 'asc' | 'desc'): void
}>()

const HIDE: Record<string, string> = {
  sm: 'hidden sm:table-cell',
  md: 'hidden md:table-cell',
  lg: 'hidden lg:table-cell',
}
const hideClass = (col: DataTableColumn) => (col.hideBelow ? HIDE[col.hideBelow] : '')

const keyOf = (row: Record<string, unknown>, i: number) =>
  typeof props.rowKey === 'function' ? props.rowKey(row) : String(row[props.rowKey] ?? i)

const display = (v: unknown) => (v === null || v === undefined || v === '' ? 'n/a' : String(v))

/** First click sorts numbers high to low and text A to Z, then the direction flips. */
const toggle = (col: DataTableColumn) => {
  if (props.sort === col.key) {
    emit('update:dir', (props.dir ?? 'desc') === 'desc' ? 'asc' : 'desc')
    return
  }
  emit('update:sort', col.key)
  emit('update:dir', col.numeric ? 'desc' : 'asc')
}
</script>
