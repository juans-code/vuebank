<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore'
import LoadState from '@/components/LoadState.vue'
import MovementList from '@/components/MovementList.vue'
import MovementDetailDialog from '@/components/MovementDetailDialog.vue'
import { useAccounts } from '@/composables/useAccounts'
import { useAuthStore } from '@/stores/auth'
import { fetchMovements } from '@/lib/movements'
import { maskAccount } from '@/lib/money'
import type { Movement, MovementType } from '@/types'

const PAGE_SIZE = 8

const auth = useAuthStore()
const { accounts, loading: accountsLoading, error: accountsError } = useAccounts()

const filters = reactive<{
  accountId: string
  type: MovementType | ''
  days: 7 | 30 | 90
}>({
  accountId: '',
  type: '',
  days: 30,
})

const movements = ref<Movement[]>([])
const loading = ref(true)
const error = ref<Error | null>(null)
const currentPage = ref(1)
const hasMore = ref(false)
const selected = ref<Movement | null>(null)

const lastDocs = new Map<number, QueryDocumentSnapshot<DocumentData> | null>()
let requestSequence = 0

const accountIds = computed(() =>
  filters.accountId ? [filters.accountId] : accounts.value.map((account) => account.id),
)

const filterKey = computed(() =>
  [filters.accountId, filters.type, filters.days, accountIds.value.join(',')].join('|'),
)

const selectedAccount = computed(
  () => accounts.value.find((account) => account.id === selected.value?.accountId) ?? null,
)

async function load(page: number) {
  const requestId = ++requestSequence
  loading.value = true
  error.value = null

  try {
    const cursor = page > 1 ? (lastDocs.get(page - 1) ?? null) : null
    const result = await fetchMovements({
      ownerId: auth.user?.uid ?? '',
      accountIds: accountIds.value,
      type: filters.type,
      days: filters.days,
      pageSize: PAGE_SIZE,
      cursor,
    })

    if (requestId !== requestSequence) return

    movements.value = result.items
    lastDocs.set(page, result.last)
    hasMore.value = result.hasMore
    currentPage.value = page
  } catch (cause) {
    if (requestId !== requestSequence) return
    error.value =
      cause instanceof Error ? cause : new Error('No pudimos cargar los movimientos.')
  } finally {
    if (requestId === requestSequence) loading.value = false
  }
}

watch(
  filterKey,
  () => {
    lastDocs.clear()
    void load(1)
  },
  { immediate: true },
)

function retry() {
  void load(currentPage.value)
}
</script>

<template>
  <div class="flex flex-col gap-5">
    <header>
      <h1 class="text-2xl font-semibold text-slate-900">Movimientos</h1>
      <p class="mt-1 text-sm text-slate-500">
        Filtra por cuenta, tipo y periodo. Los montos se muestran desde la cuenta seleccionada.
      </p>
    </header>

    <div class="flex flex-wrap gap-3">
      <select
        v-model="filters.accountId"
        class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        aria-label="Filtrar por cuenta"
      >
        <option value="">Todas mis cuentas</option>
        <option v-for="account in accounts" :key="account.id" :value="account.id">
          {{ account.alias }} · {{ maskAccount(account.number) }} ({{ account.currency }})
        </option>
      </select>

      <select
        v-model="filters.type"
        class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        aria-label="Filtrar por tipo"
      >
        <option value="">Cargos y abonos</option>
        <option value="cargo">Solo cargos</option>
        <option value="abono">Solo abonos</option>
      </select>

      <select
        v-model.number="filters.days"
        class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        aria-label="Filtrar por periodo"
      >
        <option :value="7">Últimos 7 días</option>
        <option :value="30">Últimos 30 días</option>
        <option :value="90">Últimos 90 días</option>
      </select>
    </div>

    <LoadState
      :loading="loading || accountsLoading"
      :error="accountsError || error"
      :empty="!loading && !accountsLoading && movements.length === 0"
      empty-title="No hay movimientos para este filtro"
      empty-message="Prueba con otra cuenta, otro tipo o un periodo más amplio."
      :rows="6"
      @retry="retry"
    >
      <MovementList :movements="movements" :accounts="accounts" @select="selected = $event" />
    </LoadState>

    <div class="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
      <span>{{ movements.length }} movimientos en esta página</span>
      <div class="flex items-center gap-2">
        <button
          type="button"
          class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 disabled:opacity-40"
          :disabled="currentPage <= 1 || loading"
          @click="load(currentPage - 1)"
        >
          Anterior
        </button>
        <span class="tabular-nums">Página {{ currentPage }}</span>
        <button
          type="button"
          class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 disabled:opacity-40"
          :disabled="!hasMore || loading"
          @click="load(currentPage + 1)"
        >
          Siguiente
        </button>
      </div>
    </div>

    <MovementDetailDialog
      :movement="selected"
      :account="selectedAccount"
      @close="selected = null"
    />
  </div>
</template>
