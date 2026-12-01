<script setup lang="ts">
import { computed, ref } from 'vue'
import LoadState from '@/components/LoadState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { usePendingTransfers } from '@/composables/usePendingTransfers'
import { approveTransfer, rejectTransfer } from '@/lib/transfers'
import { formatCents } from '@/lib/money'
import { formatDateTime } from '@/lib/dates'
import { reportar } from '@/lib/errors'
import { toast } from '@/lib/toasts'
import type { Transfer } from '@/types'

const { transfers, loading, error } = usePendingTransfers()

const selected = ref<Transfer | null>(null)
const action = ref<'approve' | 'reject' | null>(null)
const processing = ref(false)

const dialogTitle = computed(() =>
  action.value === 'approve' ? 'Aprobar transferencia' : 'Rechazar transferencia',
)

const dialogMessage = computed(() => {
  if (!selected.value) return ''
  const amount = formatCents(selected.value.amountCents, selected.value.currency)
  return action.value === 'approve'
    ? `Se descontarán ${amount} de la cuenta de origen y se acreditarán en la cuenta destino. Si el saldo ya no alcanza, la transferencia se rechazará automáticamente.`
    : `La transferencia por ${amount} quedará rechazada y no se moverá ningún saldo.`
})

function open(transfer: Transfer, nextAction: 'approve' | 'reject') {
  selected.value = transfer
  action.value = nextAction
}

function close() {
  selected.value = null
  action.value = null
}

async function confirm(reason: string) {
  const transfer = selected.value
  const currentAction = action.value
  if (!transfer || !currentAction) return

  processing.value = true
  try {
    if (currentAction === 'approve') {
      const result = await approveTransfer(transfer.id)
      if (result.status === 'rejected') {
        toast('La transferencia se rechazó automáticamente porque el saldo ya no alcanzaba.', 'info')
      } else {
        toast('Transferencia aprobada. Los saldos y movimientos fueron actualizados.')
      }
    } else {
      await rejectTransfer(transfer.id, reason)
      toast('Transferencia rechazada.', 'info')
    }
    close()
  } catch (cause) {
    reportar(cause, 'aprobaciones')
  } finally {
    processing.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-5">
    <header>
      <h1 class="text-2xl font-semibold text-slate-900">Aprobaciones</h1>
      <p class="mt-1 text-sm text-slate-500">
        Transferencias que superan el umbral y esperan la revisión de un analista.
      </p>
    </header>

    <LoadState
      :loading="loading"
      :error="error"
      :empty="!loading && transfers.length === 0"
      empty-title="No hay transferencias pendientes"
      empty-message="Cuando un cliente envíe una transferencia grande, aparecerá aquí."
      :rows="3"
      @retry="() => {}"
    >
      <ul class="flex flex-col gap-3">
        <li
          v-for="transfer in transfers"
          :key="transfer.id"
          class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p class="text-lg font-semibold tabular-nums text-slate-900">
                {{ formatCents(transfer.amountCents, transfer.currency) }}
              </p>
              <p class="mt-1 text-sm text-slate-500">{{ transfer.concept }}</p>
            </div>
            <StatusBadge :status="transfer.status" />
          </div>

          <dl class="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt class="text-slate-500">Desde</dt>
              <dd class="font-medium text-slate-800">{{ transfer.fromLabel }}</dd>
            </div>
            <div>
              <dt class="text-slate-500">Hacia</dt>
              <dd class="font-medium text-slate-800">{{ transfer.toLabel }}</dd>
            </div>
            <div>
              <dt class="text-slate-500">Recibida</dt>
              <dd class="font-medium text-slate-800">{{ formatDateTime(transfer.createdAt) }}</dd>
            </div>
            <div>
              <dt class="text-slate-500">Operación</dt>
              <dd class="break-all font-mono text-xs text-slate-600">{{ transfer.id }}</dd>
            </div>
          </dl>

          <div class="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              class="rounded-lg border border-rose-300 px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50"
              :disabled="processing"
              @click="open(transfer, 'reject')"
            >
              Rechazar
            </button>
            <button
              type="button"
              class="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
              :disabled="processing"
              @click="open(transfer, 'approve')"
            >
              Aprobar
            </button>
          </div>
        </li>
      </ul>
    </LoadState>

    <ConfirmDialog
      :open="selected !== null"
      :title="dialogTitle"
      :message="dialogMessage"
      :confirm-text="action === 'approve' ? 'Aprobar transferencia' : 'Rechazar transferencia'"
      :danger="action === 'reject'"
      :loading="processing"
      :reason-label="action === 'reject' ? 'Motivo del rechazo (opcional)' : ''"
      @confirm="confirm"
      @cancel="close"
    />
  </div>
</template>
