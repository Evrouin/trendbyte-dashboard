<template>
  <dl class="stat-strip text-text-secondary m-0 flex flex-wrap gap-y-4" data-test="stat-strip">
    <slot />
  </dl>
</template>

<style scoped>
.stat-strip :deep([data-test='stat']) {
  padding-right: 1.5rem;
}
.stat-strip :deep([data-test='stat'] + [data-test='stat']) {
  padding-left: 1.5rem;
  border-left: 1px solid var(--color-border);
}
@media (max-width: 639px) {
  .stat-strip :deep([data-test='stat']) {
    width: 50%;
    padding-right: 1rem;
  }
  .stat-strip :deep([data-test='stat'] + [data-test='stat']) {
    padding-left: 0;
    border-left: 0;
  }
}
</style>
