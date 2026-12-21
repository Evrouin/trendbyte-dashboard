<template>
  <div class="overflow-x-hidden">
    <NuxtLoadingIndicator color="var(--color-accent)" />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
    <Toast />
    <ColdStartNotice />
  </div>
</template>
