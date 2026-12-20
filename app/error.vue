<template>
  <NuxtLayout>
    <ErrorPage
      :error="{ statusCode: error?.statusCode, message: error?.message || error?.statusMessage }"
      @retry="retry"
      @home="goHome"
    />
    <Toast />
  </NuxtLayout>
</template>

<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

useHead({ title: `${props.error?.statusCode === 404 ? 'Page not found' : 'Error'} — TrendByte` })

const route = useRoute()

const retry = () => clearError({ redirect: route.fullPath })
const goHome = (to?: string) => clearError({ redirect: to || '/' })
</script>
