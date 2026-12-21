<template>
  <p v-if="ago" class="text-text-muted text-xs">Updated {{ ago }}</p>
</template>

<script setup lang="ts">
import type { StatusResponse } from '~/types'
import { oldestUpdate, timeAgo } from '~/utils/freshness'

const props = defineProps<{ status?: StatusResponse | null }>()

const ago = computed(() => timeAgo(oldestUpdate(props.status)))
</script>
