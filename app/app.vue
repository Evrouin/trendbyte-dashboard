<template>
  <div class="overflow-x-clip">
    <NuxtLoadingIndicator color="var(--color-accent)" />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
    <Toast />
    <ColdStartNotice />
  </div>
</template>
