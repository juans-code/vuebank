<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AccountCard from '@/components/AccountCard.vue'
import LoadState from '@/components/LoadState.vue'
import MovementList from '@/components/MovementList.vue'
import MovementDetailDialog from '@/components/MovementDetailDialog.vue'
import { useAccounts } from '@/composables/useAccounts'
import { useAuthStore } from '@/stores/auth'
import { useExchangeStore } from '@/stores/exchange'
import { fetchLatestMovements } from '@/lib/movements'
import type { Movement } from '@/types'

const auth = useAuthStore()
const exchange = useExchangeStore()
const { accounts, loading: accountsLoading, error: accountsError } = useAccounts()

const latest = ref<Movement[]>([])
const latestLoading = ref(true)
const latestError = ref<Error | null>(null)
const selected = ref<Movement | null>(null)

const loading = computed(() => accountsLoading.value || latestLoading.value)
const error = computed(() => accountsError.value || latestError.value)
const selectedAccount = computed(
  () => accounts.value.find((account) => account.id === selected.value?.accountId) ?? null,
)

async function loadLatest() {
  const user = auth.user
  if (!user) return

  latestLoading.value = true
  latestError.value = null

  try {
    latest.value = await fetchLatestMovements(user.uid, 5)
  } catch (cause) {
    latestError.value =
      cause instanceof Error ? cause : new Error('No pudimos cargar tus últimos movimientos.')
  } finally {
    latestLoading.value = false
  }
}

onMounted(() => {
  void loadLatest()
  void exchange.load()
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p class="text-sm text-slate-500">Hola, {{ auth.displayName || 'cliente' }}</p>
        <h1 class="text-2xl font-semibold text-slate-900">Tu resumen</h1>
      </div>
      <div class="flex flex-wrap gap-2">
        <RouterLink
          to="/movimientos"
          class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
        >
          Ver movimientos
        </RouterLink>
        <RouterLink
          to="/transferir"
          class="rounded-lg bg-teal-600 px-3 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          Transferir
        </RouterLink>
      </div>
    </header>

    <LoadState :loading="loading" :error="error" :rows="3" @retry="loadLatest">
      <div v-if="accounts.length === 0" class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <p class="font-medium text-slate-800">No tienes cuentas asignadas</p>
        <p class="mt-1 text-sm text-slate-500">
          Este usuario no tiene cuentas bancarias. Para la demo usa
          <span class="font-medium text-slate-700">cliente1@vuebank.pe</span>.
        </p>
      </div>

      <template v-else>
        <div class="grid gap-4 sm:grid-cols-2">
          <AccountCard v-for="account in accounts" :key="account.id" :account="account" />
        </div>

        <div class="grid gap-6 lg:grid-cols-[1fr_18rem]">
          <section class="flex flex-col gap-3">
            <div class="flex items-center justify-between">
              <h2 class="font-semibold text-slate-900">Últimos movimientos</h2>
              <RouterLink to="/movimientos" class="text-sm text-teal-700 hover:underline">
                Ver todos
              </RouterLink>
            </div>

            <LoadState
              :loading="latestLoading"
              :error="latestError"
              :empty="!latestLoading && latest.length === 0"
              empty-title="Aún no hay movimientos"
              empty-message="Cuando hagas una transferencia o recibas un abono aparecerá aquí."
              :rows="3"
              @retry="loadLatest"
            >
              <MovementList :movements="latest" :accounts="accounts" compact @select="selected = $event" />
            </LoadState>
          </section>

          <aside class="flex flex-col gap-4">
            <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div class="flex items-center justify-between gap-2">
                <h2 class="text-sm font-semibold text-slate-900">Tipo de cambio</h2>
                <RouterLink to="/tipo-cambio" class="text-xs text-teal-700 hover:underline">
                  Ver más
                </RouterLink>
              </div>

              <p v-if="exchange.loading && exchange.rate === null" class="mt-3 text-sm text-slate-400">
                Consultando…
              </p>
              <p v-else-if="exchange.error" class="mt-3 text-sm text-rose-600">
                No disponible
              </p>
              <template v-else-if="exchange.buy !== null && exchange.sell !== null">
                <p class="mt-2 text-xs text-slate-500">1 USD</p>
                <div class="mt-1 flex justify-between text-sm">
                  <span class="text-slate-600">Compra</span>
                  <span class="font-semibold tabular-nums text-slate-900">S/ {{ exchange.buy.toFixed(4) }}</span>
                </div>
                <div class="mt-1 flex justify-between text-sm">
                  <span class="text-slate-600">Venta</span>
                  <span class="font-semibold tabular-nums text-slate-900">S/ {{ exchange.sell.toFixed(4) }}</span>
                </div>
                <p v-if="exchange.fetchedAt" class="mt-3 text-xs text-slate-400">
                  Actualizado: {{ exchange.fetchedAt.toLocaleTimeString('es-PE') }}
                </p>
              </template>
            </section>

            <RouterLink
              v-if="auth.role === 'analyst'"
              to="/approvals"
              class="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm transition hover:bg-amber-100"
            >
              <p class="text-sm font-semibold text-amber-900">Bandeja del analista</p>
              <p class="mt-1 text-sm text-amber-800">
                Revisa las transferencias pendientes de aprobación.
              </p>
            </RouterLink>
          </aside>
        </div>
      </template>
    </LoadState>

    <MovementDetailDialog
      :movement="selected"
      :account="selectedAccount"
      @close="selected = null"
    />
  </div>
</template>
