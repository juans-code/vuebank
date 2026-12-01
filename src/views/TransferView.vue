<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useForm } from 'vee-validate'
import { z } from 'zod'
import LoadState from '@/components/LoadState.vue'
import { useAccounts } from '@/composables/useAccounts'
import { useDebounced } from '@/composables/useDebounced'
import { useAuthStore } from '@/stores/auth'
import { conEsquema } from '@/lib/schema'
import {
  CURRENCY_SYMBOL,
  formatCents,
  maskAccount,
  normalizeAccountNumber,
  parseAmountToCents,
  thresholdCents,
} from '@/lib/money'
import { getDirectoryEntry, createTransfer, type TransferDestination } from '@/lib/transfers'
import { mensajeError, reportar } from '@/lib/errors'
import { toast } from '@/lib/toasts'
import type { DirectoryEntry } from '@/types'

const auth = useAuthStore()
const router = useRouter()
const { accounts, loading: accountsLoading, error: accountsError } = useAccounts()

const step = ref<1 | 2>(1)
const submitting = ref(false)
const lookupLoading = ref(false)
const lookupError = ref('')
const destinoEntry = ref<DirectoryEntry | null>(null)

const transferSchema = z
  .object({
    cuentaOrigenId: z.string().min(1, 'Elige una cuenta de origen'),
    destinoTipo: z.enum(['propia', 'tercero']),
    cuentaDestinoId: z.string().optional(),
    numeroDestino: z.string().optional(),
    monto: z
      .string()
      .trim()
      .min(1, 'Escribe un monto')
      .regex(/^\d{1,9}(?:[.,]\d{1,2})?$/, 'Usa un monto válido con máximo 2 decimales'),
    concepto: z.string().max(80, 'Máximo 80 caracteres').optional(),
  })
  .superRefine((data, ctx) => {
    const from = accounts.value.find((account) => account.id === data.cuentaOrigenId)
    if (!from) {
      ctx.addIssue({
        code: 'custom',
        path: ['cuentaOrigenId'],
        message: 'Elige una cuenta de origen',
      })
      return
    }

    const amountCents = parseAmountToCents(data.monto)
    if (amountCents === null || amountCents <= 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['monto'],
        message: 'El monto debe ser mayor que 0',
      })
    } else if (amountCents > from.balanceCents) {
      ctx.addIssue({
        code: 'custom',
        path: ['monto'],
        message: 'El monto supera el saldo disponible',
      })
    }

    if (data.destinoTipo === 'propia') {
      const to = accounts.value.find((account) => account.id === data.cuentaDestinoId)
      if (!to) {
        ctx.addIssue({
          code: 'custom',
          path: ['cuentaDestinoId'],
          message: 'Elige una cuenta destino',
        })
      } else {
        if (to.id === from.id) {
          ctx.addIssue({
            code: 'custom',
            path: ['cuentaDestinoId'],
            message: 'La cuenta destino debe ser distinta a la de origen',
          })
        }
        if (to.currency !== from.currency) {
          ctx.addIssue({
            code: 'custom',
            path: ['cuentaDestinoId'],
            message: 'Las cuentas deben tener la misma moneda',
          })
        }
      }
      return
    }

    const entry = destinoEntry.value
    if (!entry) {
      ctx.addIssue({
        code: 'custom',
        path: ['numeroDestino'],
        message: 'Verifica que la cuenta destino exista',
      })
      return
    }

    if (entry.accountId === from.id) {
      ctx.addIssue({
        code: 'custom',
        path: ['numeroDestino'],
        message: 'La cuenta destino debe ser distinta a la de origen',
      })
    }
    if (entry.currency !== from.currency) {
      ctx.addIssue({
        code: 'custom',
        path: ['numeroDestino'],
        message: 'Las cuentas deben tener la misma moneda',
      })
    }
  })

const { defineField, errors, handleSubmit, validateField } = useForm({
  validationSchema: conEsquema(transferSchema),
  initialValues: {
    cuentaOrigenId: '',
    destinoTipo: 'propia' as 'propia' | 'tercero',
    cuentaDestinoId: '',
    numeroDestino: '',
    monto: '',
    concepto: '',
  },
})

const [cuentaOrigenId] = defineField('cuentaOrigenId')
const [destinoTipo] = defineField('destinoTipo')
const [cuentaDestinoId] = defineField('cuentaDestinoId')
const [numeroDestino] = defineField('numeroDestino')
const [monto] = defineField('monto')
const [concepto] = defineField('concepto')

const numeroDestinoValue = computed(() => numeroDestino.value ?? '')
const debouncedNumero = useDebounced(numeroDestinoValue, 400)

const origen = computed(() => accounts.value.find((account) => account.id === cuentaOrigenId.value))

const cuentasDestino = computed(() => {
  if (!origen.value) return []
  return accounts.value.filter(
    (account) => account.id !== origen.value?.id && account.currency === origen.value?.currency,
  )
})

const destino = computed<TransferDestination | null>(() => {
  if (destinoTipo.value === 'propia') {
    const to = accounts.value.find((account) => account.id === cuentaDestinoId.value)
    if (!to) return null
    return {
      accountId: to.id,
      ownerId: to.ownerId,
      currency: to.currency,
      label: `${to.alias} · ${maskAccount(to.number)}`,
    }
  }

  const entry = destinoEntry.value
  if (!entry) return null
  return {
    accountId: entry.accountId,
    ownerId: entry.ownerId,
    currency: entry.currency,
    label: `${entry.holderName} · ${maskAccount(entry.number)}`,
  }
})

const amountCents = computed(() => parseAmountToCents(monto.value ?? '') ?? 0)
const pending = computed(() =>
  origen.value ? amountCents.value > thresholdCents(origen.value.currency) : false,
)

let lookupSequence = 0

watch(numeroDestino, () => {
  destinoEntry.value = null
  lookupError.value = ''
})

watch(debouncedNumero, async (value) => {
  const normalized = normalizeAccountNumber(value)
  if (!normalized) return

  if (normalized.length < 8) {
    lookupError.value = 'Ingresa el número de cuenta completo.'
    return
  }

  const requestId = ++lookupSequence
  lookupLoading.value = true
  lookupError.value = ''

  try {
    const entry = await getDirectoryEntry(normalized)
    if (requestId !== lookupSequence) return
    if (!entry) {
      destinoEntry.value = null
      lookupError.value = 'No encontramos una cuenta con ese número.'
    } else {
      destinoEntry.value = entry
      lookupError.value = ''
    }
    // VeeValidate valida al teclear; al resolver la búsqueda hay que volver
    // a validar para que el mensaje de error desaparezca.
    void validateField('numeroDestino')
  } catch (cause) {
    if (requestId === lookupSequence) {
      destinoEntry.value = null
      lookupError.value = mensajeError(cause)
      void validateField('numeroDestino')
    }
  } finally {
    if (requestId === lookupSequence) lookupLoading.value = false
  }
})

watch(cuentaOrigenId, () => {
  if (cuentaDestinoId.value && !cuentasDestino.value.some((account) => account.id === cuentaDestinoId.value)) {
    cuentaDestinoId.value = ''
  }
})

const continuar = handleSubmit(() => {
  step.value = 2
})

async function confirmar() {
  if (!origen.value || !destino.value || amountCents.value <= 0) {
    step.value = 1
    return
  }

  submitting.value = true
  try {
    const result = await createTransfer({
      from: origen.value,
      to: destino.value,
      amountCents: amountCents.value,
      concept: concepto.value ?? '',
    })

    toast(
      result.status === 'pending'
        ? 'Transferencia enviada. Quedará pendiente hasta que un analista la apruebe.'
        : 'Transferencia realizada correctamente.',
      result.status === 'pending' ? 'info' : 'ok',
    )
    await router.push({ name: 'transfer-result', params: { id: result.id } })
  } catch (cause) {
    reportar(cause, 'transferir')
  } finally {
    submitting.value = false
  }
}

function volver() {
  step.value = 1
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <header>
      <h1 class="text-2xl font-semibold text-slate-900">Transferir</h1>
      <p class="mt-1 text-sm text-slate-500">
        Solo entre cuentas de la misma moneda. Las transferencias grandes requieren aprobación.
      </p>
    </header>

    <ol class="grid gap-2 text-sm sm:grid-cols-3">
      <li
        class="rounded-xl border px-4 py-3"
        :class="step === 1 ? 'border-teal-300 bg-teal-50 text-teal-800' : 'border-slate-200 bg-white text-slate-500'"
      >
        <span class="font-semibold">1.</span> Datos
      </li>
      <li
        class="rounded-xl border px-4 py-3"
        :class="step === 2 ? 'border-teal-300 bg-teal-50 text-teal-800' : 'border-slate-200 bg-white text-slate-500'"
      >
        <span class="font-semibold">2.</span> Confirmación
      </li>
      <li class="rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-400">
        <span class="font-semibold">3.</span> Voucher
      </li>
    </ol>

    <LoadState
      :loading="accountsLoading"
      :error="accountsError"
      :empty="!accountsLoading && accounts.length === 0"
      empty-title="No tienes cuentas para transferir"
      empty-message="Usa un usuario de prueba como cliente1@vuebank.pe para ver cuentas y movimientos."
      @retry="() => {}"
    >
      <form
        v-if="step === 1"
        class="flex max-w-2xl flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        @submit="continuar"
      >
        <label class="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Cuenta de origen
          <select
            v-model="cuentaOrigenId"
            class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal"
          >
            <option value="" disabled>Elige una cuenta</option>
            <option v-for="account in accounts" :key="account.id" :value="account.id">
              {{ account.alias }} · {{ maskAccount(account.number) }} ·
              {{ formatCents(account.balanceCents, account.currency) }}
            </option>
          </select>
          <span v-if="errors.cuentaOrigenId" class="text-xs text-rose-600">
            {{ errors.cuentaOrigenId }}
          </span>
        </label>

        <fieldset class="flex flex-col gap-2">
          <legend class="text-sm font-medium text-slate-700">Cuenta destino</legend>
          <div class="grid gap-2 sm:grid-cols-2">
            <label
              class="flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-sm"
              :class="destinoTipo === 'propia' ? 'border-teal-300 bg-teal-50' : 'border-slate-300 bg-white'"
            >
              <input v-model="destinoTipo" type="radio" value="propia" class="accent-teal-600" />
              Una cuenta mía
            </label>
            <label
              class="flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-sm"
              :class="destinoTipo === 'tercero' ? 'border-teal-300 bg-teal-50' : 'border-slate-300 bg-white'"
            >
              <input v-model="destinoTipo" type="radio" value="tercero" class="accent-teal-600" />
              Una cuenta de tercero
            </label>
          </div>
        </fieldset>

        <div v-if="destinoTipo === 'propia'" class="flex flex-col gap-1 text-sm font-medium text-slate-700">
          <label for="cuenta-destino">Cuenta destino</label>
          <select
            id="cuenta-destino"
            v-model="cuentaDestinoId"
            class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal"
          >
            <option value="" disabled>Elige una cuenta</option>
            <option v-for="account in cuentasDestino" :key="account.id" :value="account.id">
              {{ account.alias }} · {{ maskAccount(account.number) }} ·
              {{ formatCents(account.balanceCents, account.currency) }}
            </option>
          </select>
          <p v-if="origen && cuentasDestino.length === 0" class="text-xs font-normal text-amber-700">
            No tienes otra cuenta en {{ origen.currency }}. Usa una cuenta de tercero.
          </p>
          <span v-if="errors.cuentaDestinoId" class="text-xs text-rose-600">
            {{ errors.cuentaDestinoId }}
          </span>
        </div>

        <div v-else class="flex flex-col gap-1 text-sm font-medium text-slate-700">
          <label for="numero-destino">Número de cuenta del tercero</label>
          <input
            id="numero-destino"
            v-model="numeroDestino"
            type="text"
            inputmode="numeric"
            autocomplete="off"
            placeholder="Ej. 0011000200017712"
            class="rounded-lg border border-slate-300 px-3 py-2.5 font-normal"
          />
          <p v-if="lookupLoading" class="text-xs font-normal text-slate-500">Buscando cuenta…</p>
          <p v-else-if="destinoEntry" class="text-xs font-normal text-emerald-700">
            {{ destinoEntry.holderName }} · {{ destinoEntry.currency }} ·
            {{ maskAccount(destinoEntry.number) }}
          </p>
          <p v-else-if="lookupError" class="text-xs font-normal text-rose-600">{{ lookupError }}</p>
          <span
            v-if="errors.numeroDestino && !lookupLoading && !destinoEntry && !lookupError"
            class="text-xs text-rose-600"
          >
            {{ errors.numeroDestino }}
          </span>
        </div>

        <label class="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Monto
          <div class="flex items-center rounded-lg border border-slate-300 bg-white focus-within:border-teal-500">
            <span class="px-3 text-sm text-slate-500">
              {{ origen ? CURRENCY_SYMBOL[origen.currency] : 'S/' }}
            </span>
            <input
              v-model="monto"
              type="text"
              inputmode="decimal"
              placeholder="0.00"
              class="w-full rounded-r-lg px-1 py-2.5 text-base outline-none"
            />
          </div>
          <span v-if="origen" class="text-xs font-normal text-slate-500">
            Saldo disponible: {{ formatCents(origen.balanceCents, origen.currency) }}
          </span>
          <span v-if="errors.monto" class="text-xs text-rose-600">{{ errors.monto }}</span>
        </label>

        <label class="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Concepto (opcional)
          <input
            v-model="concepto"
            type="text"
            maxlength="80"
            placeholder="Ej. Pago de alquiler"
            class="rounded-lg border border-slate-300 px-3 py-2.5 font-normal"
          />
          <span v-if="errors.concepto" class="text-xs text-rose-600">{{ errors.concepto }}</span>
        </label>

        <p class="rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-500">
          Una transferencia mayor a S/ 5,000 o US$ 1,500 quedará pendiente de aprobación. El saldo
          se descuenta solo cuando el analista la apruebe.
        </p>

        <button
          type="submit"
          class="rounded-lg bg-teal-600 px-4 py-2.5 font-medium text-white transition hover:bg-teal-700"
        >
          Continuar
        </button>
      </form>

      <section
        v-else
        class="flex max-w-2xl flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <div>
          <p class="text-sm text-slate-500">Revisa los datos antes de confirmar</p>
          <h2 class="mt-1 text-xl font-semibold text-slate-900">Confirmar transferencia</h2>
        </div>

        <dl class="grid gap-3 text-sm">
          <div class="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
            <dt class="text-slate-500">Desde</dt>
            <dd class="text-right font-medium text-slate-900">
              {{ origen?.alias }} · {{ origen ? maskAccount(origen.number) : '' }}
            </dd>
          </div>
          <div class="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
            <dt class="text-slate-500">Hacia</dt>
            <dd class="text-right font-medium text-slate-900">{{ destino?.label }}</dd>
          </div>
          <div class="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
            <dt class="text-slate-500">Monto</dt>
            <dd class="text-right text-lg font-semibold tabular-nums text-slate-900">
              {{ origen ? formatCents(amountCents, origen.currency) : '' }}
            </dd>
          </div>
          <div class="flex items-start justify-between gap-4">
            <dt class="text-slate-500">Concepto</dt>
            <dd class="text-right font-medium text-slate-900">
              {{ concepto || 'Transferencia' }}
            </dd>
          </div>
        </dl>

        <p
          v-if="pending"
          class="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          Esta transferencia queda <strong>pendiente</strong>. El saldo se descontará cuando un
          analista la apruebe y se volverá a validar el saldo en ese momento.
        </p>
        <p v-else class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          La transferencia se procesará de inmediato y actualizará ambas cuentas de forma atómica.
        </p>

        <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            class="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
            :disabled="submitting"
            @click="volver"
          >
            Volver
          </button>
          <button
            type="button"
            class="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
            :disabled="submitting"
            @click="confirmar"
          >
            {{ submitting ? 'Procesando…' : 'Confirmar transferencia' }}
          </button>
        </div>

        <p class="text-xs text-slate-400">
          Sesión de {{ auth.displayName || 'usuario' }}. Operación registrada en Firestore.
        </p>
      </section>
    </LoadState>
  </div>
</template>
