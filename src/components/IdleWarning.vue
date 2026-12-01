<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ secondsLeft: number }>()
defineEmits<{ stay: []; logout: [] }>()

const clock = computed(() => {
  const minutes = Math.floor(props.secondsLeft / 60)
  const seconds = props.secondsLeft % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
})
</script>

<template>
  <div class="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4" role="alertdialog" aria-modal="true">
    <div class="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-slate-200">
      <p class="text-xs font-semibold uppercase tracking-wide text-amber-600">Sesión por expirar</p>
      <h2 class="mt-1 text-xl font-semibold text-slate-900">¿Sigues ahí?</h2>
      <p class="mt-2 text-sm text-slate-600">
        Por seguridad, cerraremos tu sesión por inactividad en
        <span class="font-semibold tabular-nums text-slate-900">{{ clock }}</span>.
      </p>

      <div class="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          class="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
          @click="$emit('logout')"
        >
          Cerrar sesión
        </button>
        <button
          type="button"
          class="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
          @click="$emit('stay')"
        >
          Seguir conectado
        </button>
      </div>
    </div>
  </div>
</template>
