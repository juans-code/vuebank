<script setup lang="ts">
import { ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    message?: string
    confirmText?: string
    cancelText?: string
    danger?: boolean
    loading?: boolean
    reasonLabel?: string
    reasonRequired?: boolean
  }>(),
  {
    message: '',
    confirmText: 'Confirmar',
    cancelText: 'Cancelar',
    danger: false,
    loading: false,
    reasonLabel: '',
    reasonRequired: false,
  },
)

const emit = defineEmits<{
  confirm: [reason: string]
  cancel: []
}>()

const reason = ref('')

watch(
  () => props.open,
  (open) => {
    if (open) reason.value = ''
  },
)

function submit() {
  if (props.reasonRequired && !reason.value.trim()) return
  emit('confirm', reason.value.trim())
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      @click.self="$emit('cancel')"
    >
      <form
        class="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-slate-200"
        @submit.prevent="submit"
      >
        <h2 class="text-lg font-semibold text-slate-900">{{ title }}</h2>
        <p v-if="message" class="mt-2 text-sm text-slate-600">{{ message }}</p>

        <label v-if="reasonLabel" class="mt-4 flex flex-col gap-1 text-sm">
          {{ reasonLabel }}
          <textarea
            v-model="reason"
            rows="3"
            class="rounded-lg border border-slate-300 px-3 py-2"
            :required="reasonRequired"
          ></textarea>
        </label>

        <div class="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            class="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
            :disabled="loading"
            @click="$emit('cancel')"
          >
            {{ cancelText }}
          </button>
          <button
            type="submit"
            class="rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            :class="danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-teal-600 hover:bg-teal-700'"
            :disabled="loading || (reasonRequired && !reason.trim())"
          >
            {{ loading ? 'Procesando…' : confirmText }}
          </button>
        </div>
      </form>
    </div>
  </Teleport>
</template>
