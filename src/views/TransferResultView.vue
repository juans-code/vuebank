<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { doc, getDoc } from 'firebase/firestore'
import LoadState from '@/components/LoadState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { db } from '@/firebase'
import { toTransfer } from '@/lib/firestore-mappers'
import { formatCents } from '@/lib/money'
import { formatDateTime } from '@/lib/dates'
import type { Transfer } from '@/types'

const route = useRoute()
const transfer = ref<Transfer | null>(null)
const loading = ref(true)
const error = ref<Error | null>(null)

async function load() {
  loading.value = true
  error.value = null

  try {
    const snapshot = await getDoc(doc(db, 'transfers', String(route.params.id)))
    if (!snapshot.exists()) {
      error.value = new Error('No encontramos esta transferencia.')
      return
    }
    transfer.value = toTransfer(snapshot.id, snapshot.data())
  } catch (cause) {
    error.value =
      cause instanceof Error ? cause : new Error('No pudimos cargar el comprobante.')
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="mx-auto flex w-full max-w-2xl flex-col gap-5">
    <LoadState :loading="loading" :error="error" :rows="4" @retry="load">
      <template v-if="transfer">
        <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Comprobante de transferencia
              </p>
              <h1 class="mt-1 text-2xl font-semibold text-slate-900">
                {{ formatCents(transfer.amountCents, transfer.currency) }}
              </h1>
            </div>
            <StatusBadge :status="transfer.status" />
          </div>

          <p
            v-if="transfer.status === 'pending'"
            class="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            La transferencia quedó pendiente de aprobación. El saldo todavía no fue descontado.
          </p>
          <p
            v-else-if="transfer.status === 'completed'"
            class="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          >
            Transferencia completada. El saldo de ambas cuentas ya fue actualizado.
          </p>
          <div
            v-else
            class="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
          >
            <p class="font-medium">Transferencia rechazada</p>
            <p class="mt-1">{{ transfer.rejectionReason || 'No se realizó el movimiento de saldo.' }}</p>
          </div>

          <dl class="mt-6 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt class="text-slate-500">Desde</dt>
              <dd class="mt-0.5 font-medium text-slate-900">{{ transfer.fromLabel }}</dd>
            </div>
            <div>
              <dt class="text-slate-500">Hacia</dt>
              <dd class="mt-0.5 font-medium text-slate-900">{{ transfer.toLabel }}</dd>
            </div>
            <div>
              <dt class="text-slate-500">Concepto</dt>
              <dd class="mt-0.5 font-medium text-slate-900">{{ transfer.concept }}</dd>
            </div>
            <div>
              <dt class="text-slate-500">Fecha</dt>
              <dd class="mt-0.5 font-medium text-slate-900">{{ formatDateTime(transfer.createdAt) }}</dd>
            </div>
            <div class="sm:col-span-2">
              <dt class="text-slate-500">Operación</dt>
              <dd class="mt-0.5 break-all font-mono text-xs text-slate-600">{{ transfer.id }}</dd>
            </div>
            <div v-if="transfer.reviewedAt" class="sm:col-span-2">
              <dt class="text-slate-500">Revisada por un analista</dt>
              <dd class="mt-0.5 font-medium text-slate-900">{{ formatDateTime(transfer.reviewedAt) }}</dd>
            </div>
          </dl>
        </div>

        <div class="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <RouterLink
            to="/movimientos"
            class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-center text-sm text-slate-700 hover:bg-slate-50"
          >
            Ver movimientos
          </RouterLink>
          <RouterLink
            to="/transferir"
            class="rounded-lg bg-teal-600 px-4 py-2 text-center text-sm font-medium text-white hover:bg-teal-700"
          >
            Nueva transferencia
          </RouterLink>
          <RouterLink
            to="/"
            class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-center text-sm text-slate-700 hover:bg-slate-50"
          >
            Ir al inicio
          </RouterLink>
        </div>
      </template>
    </LoadState>
  </div>
</template>
