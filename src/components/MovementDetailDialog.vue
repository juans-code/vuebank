<script setup lang="ts">
import { formatCents, maskAccount } from '@/lib/money'
import { formatDateTime } from '@/lib/dates'
import type { Account, Movement } from '@/types'

defineProps<{
  movement: Movement | null
  account?: Account | null
}>()

defineEmits<{ close: [] }>()
</script>

<template>
  <Teleport to="body">
    <div
      v-if="movement"
      class="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      @click.self="$emit('close')"
    >
      <div class="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-slate-200">
        <div class="flex items-start justify-between gap-4">
          <div>
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Movimiento</p>
            <h2 class="mt-1 text-xl font-semibold text-slate-900">{{ movement.concept }}</h2>
          </div>
          <button
            type="button"
            class="rounded-md px-2 text-2xl leading-none text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Cerrar detalle"
            @click="$emit('close')"
          >
            ×
          </button>
        </div>

        <p
          class="mt-5 text-3xl font-semibold tabular-nums"
          :class="movement.amountCents < 0 ? 'text-slate-800' : 'text-emerald-600'"
        >
          {{ movement.amountCents > 0 ? '+' : '' }}{{ formatCents(movement.amountCents, movement.currency) }}
        </p>

        <dl class="mt-5 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt class="text-slate-500">Fecha</dt>
            <dd class="font-medium text-slate-800">{{ formatDateTime(movement.date) }}</dd>
          </div>
          <div>
            <dt class="text-slate-500">Tipo</dt>
            <dd class="font-medium text-slate-800">
              {{ movement.type === 'abono' ? 'Abono' : 'Cargo' }}
            </dd>
          </div>
          <div>
            <dt class="text-slate-500">Categoría</dt>
            <dd class="font-medium text-slate-800">{{ movement.category }}</dd>
          </div>
          <div>
            <dt class="text-slate-500">Cuenta</dt>
            <dd class="font-medium text-slate-800">
              <template v-if="account">
                {{ account.alias }} · {{ maskAccount(account.number) }}
              </template>
              <template v-else>Cuenta {{ movement.accountId }}</template>
            </dd>
          </div>
          <div v-if="movement.transferId" class="sm:col-span-2">
            <dt class="text-slate-500">Transferencia</dt>
            <dd class="break-all font-mono text-xs text-slate-700">{{ movement.transferId }}</dd>
          </div>
        </dl>

        <button
          type="button"
          class="mt-6 w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          @click="$emit('close')"
        >
          Cerrar
        </button>
      </div>
    </div>
  </Teleport>
</template>
