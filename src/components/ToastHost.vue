<script setup lang="ts">
import { dismissToast, toasts, type Toast } from '@/lib/toasts'

const styles: Record<Toast['type'], string> = {
  ok: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  error: 'border-rose-200 bg-rose-50 text-rose-900',
  info: 'border-sky-200 bg-sky-50 text-sky-900',
}

const labels: Record<Toast['type'], string> = {
  ok: 'Listo',
  error: 'Error',
  info: 'Aviso',
}
</script>

<template>
  <div
    class="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center gap-2 px-4 sm:items-end sm:px-6"
    aria-live="polite"
  >
    <TransitionGroup
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-2 opacity-0"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="translate-y-2 opacity-0"
    >
      <div
        v-for="item in toasts"
        :key="item.id"
        class="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border px-4 py-3 shadow-lg"
        :class="styles[item.type]"
        role="status"
      >
        <div class="min-w-0 flex-1">
          <p class="text-xs font-semibold uppercase tracking-wide opacity-70">
            {{ labels[item.type] }}
          </p>
          <p class="mt-0.5 text-sm">{{ item.text }}</p>
        </div>
        <button
          type="button"
          class="rounded-md px-1.5 text-lg leading-none opacity-60 hover:opacity-100"
          aria-label="Cerrar aviso"
          @click="dismissToast(item.id)"
        >
          ×
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>
