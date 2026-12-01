<script setup lang="ts">
import { computed } from 'vue'
import type { TransferStatus } from '@/types'

const props = defineProps<{ status: TransferStatus }>()

const config = computed(() => {
  if (props.status === 'completed') {
    return { label: 'Completada', classes: 'bg-emerald-50 text-emerald-700 ring-emerald-200' }
  }
  if (props.status === 'rejected') {
    return { label: 'Rechazada', classes: 'bg-rose-50 text-rose-700 ring-rose-200' }
  }
  return { label: 'Pendiente', classes: 'bg-amber-50 text-amber-700 ring-amber-200' }
})
</script>

<template>
  <span
    class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset"
    :class="config.classes"
  >
    {{ config.label }}
  </span>
</template>
