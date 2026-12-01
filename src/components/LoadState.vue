<script setup lang="ts">
withDefaults(
  defineProps<{
    loading?: boolean
    error?: Error | null
    empty?: boolean
    emptyTitle?: string
    emptyMessage?: string
    rows?: number
  }>(),
  {
    loading: false,
    error: null,
    empty: false,
    emptyTitle: 'Sin datos',
    emptyMessage: 'Todavía no hay información para mostrar.',
    rows: 4,
  },
)

defineEmits<{ retry: [] }>()
</script>

<template>
  <div
    v-if="error"
    role="alert"
    class="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-900"
  >
    <p class="font-semibold">No pudimos cargar la información</p>
    <p class="mt-1 text-sm">{{ error.message }}</p>
    <button
      type="button"
      class="mt-4 rounded-lg bg-rose-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-rose-700"
      @click="$emit('retry')"
    >
      Reintentar
    </button>
  </div>

  <div v-else-if="loading" class="flex animate-pulse flex-col gap-2" aria-busy="true">
    <div v-for="row in rows" :key="row" class="h-14 rounded-xl bg-slate-200/80"></div>
  </div>

  <div
    v-else-if="empty"
    class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center"
  >
    <p class="font-medium text-slate-800">{{ emptyTitle }}</p>
    <p class="mt-1 text-sm text-slate-500">{{ emptyMessage }}</p>
    <div v-if="$slots['empty-action']" class="mt-4">
      <slot name="empty-action" />
    </div>
  </div>

  <slot v-else />
</template>
