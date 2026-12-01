<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useExchangeStore } from '@/stores/exchange'
import { formatCents } from '@/lib/money'
import { formatDateTime, formatTime } from '@/lib/dates'

const exchange = useExchangeStore()

const amount = ref('100')
const direction = ref<'USD_PEN' | 'PEN_USD'>('USD_PEN')

function formatRate(value: number | null) {
  if (value === null) return '—'
  return new Intl.NumberFormat('es-PE', {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  }).format(value)
}

const converter = computed(() => {
  const parsed = Number(amount.value.replace(',', '.'))
  if (!Number.isFinite(parsed) || parsed <= 0) return null
  if (exchange.buy === null || exchange.sell === null) return null

  if (direction.value === 'USD_PEN') {
    return {
      label: 'Recibes',
      value: formatCents(Math.round(parsed * exchange.buy * 100), 'PEN'),
      rate: exchange.buy,
    }
  }

  return {
    label: 'Recibes',
    value: formatCents(Math.round((parsed / exchange.sell) * 100), 'USD'),
    rate: exchange.sell,
  }
})

onMounted(() => {
  void exchange.load()
})
</script>

<template>
  <div class="flex flex-col gap-5">
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-2xl font-semibold text-slate-900">Tipo de cambio</h1>
        <p class="mt-1 text-sm text-slate-500">
          Compra y venta de dólares referencial, con caché en Pinia.
        </p>
      </div>
      <button
        type="button"
        class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        :disabled="exchange.loading"
        @click="exchange.load(true)"
      >
        {{ exchange.loading ? 'Actualizando…' : 'Actualizar' }}
      </button>
    </header>

    <div v-if="exchange.error && exchange.rate === null" class="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-900">
      <p class="font-semibold">No pudimos obtener el tipo de cambio</p>
      <p class="mt-1 text-sm">{{ exchange.error }}</p>
      <button
        type="button"
        class="mt-3 rounded-lg bg-rose-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-rose-700"
        @click="exchange.load(true)"
      >
        Reintentar
      </button>
    </div>

    <div v-else-if="exchange.loading && exchange.rate === null" class="grid gap-4 sm:grid-cols-2">
      <div class="h-32 animate-pulse rounded-2xl bg-slate-200/80"></div>
      <div class="h-32 animate-pulse rounded-2xl bg-slate-200/80"></div>
    </div>

    <template v-else>
      <div class="grid gap-4 sm:grid-cols-2">
        <article class="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <p class="text-sm font-medium text-emerald-800">Compra</p>
          <p class="mt-1 text-3xl font-semibold tabular-nums text-emerald-900">
            S/ {{ formatRate(exchange.buy) }}
          </p>
          <p class="mt-2 text-xs text-emerald-700">Tasa base × 0.985</p>
        </article>
        <article class="rounded-2xl border border-sky-200 bg-sky-50 p-5">
          <p class="text-sm font-medium text-sky-800">Venta</p>
          <p class="mt-1 text-3xl font-semibold tabular-nums text-sky-900">
            S/ {{ formatRate(exchange.sell) }}
          </p>
          <p class="mt-2 text-xs text-sky-700">Tasa base × 1.015</p>
        </article>
      </div>

      <p class="text-xs text-slate-500">
        Tasa base: 1 USD = S/ {{ formatRate(exchange.rate) }}.
        <template v-if="exchange.fetchedAt">
          Consultada: {{ formatTime(exchange.fetchedAt) }} ·
        </template>
        <template v-if="exchange.apiUpdatedAt">
          Última actualización de la API: {{ formatDateTime(exchange.apiUpdatedAt) }}.
        </template>
      </p>

      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 class="font-semibold text-slate-900">Conversor referencial</h2>
        <p class="mt-1 text-sm text-slate-500">
          Compra: el banco compra dólares. Venta: el banco vende dólares.
        </p>

        <div class="mt-5 grid gap-3 sm:grid-cols-2">
          <label class="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Tengo
            <div class="flex gap-2">
              <input
                v-model="amount"
                type="text"
                inputmode="decimal"
                class="w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal"
              />
              <select
                v-model="direction"
                class="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
                aria-label="Moneda de origen"
              >
                <option value="USD_PEN">USD → PEN</option>
                <option value="PEN_USD">PEN → USD</option>
              </select>
            </div>
          </label>

          <div class="rounded-xl bg-slate-50 p-4">
            <p class="text-sm text-slate-500">{{ converter?.label ?? 'Resultado' }}</p>
            <p class="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
              {{ converter?.value ?? '—' }}
            </p>
            <p v-if="converter" class="mt-1 text-xs text-slate-500">
              Tasa usada: {{ formatRate(converter.rate) }}
            </p>
            <p v-else class="mt-1 text-xs text-rose-600">Escribe un monto mayor que 0.</p>
          </div>
        </div>

        <p class="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-900">
          Conversión informativa. No se ejecuta ninguna operación de compra o venta de divisas.
        </p>
      </section>
    </template>
  </div>
</template>
