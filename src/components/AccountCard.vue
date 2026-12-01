<script setup lang="ts">
import { computed } from 'vue'
import { formatCents, maskAccount } from '@/lib/money'
import type { Account } from '@/types'

const props = defineProps<{ account: Account }>()

const currencyClasses = computed(() =>
  props.account.currency === 'PEN'
    ? 'bg-teal-50 text-teal-700 ring-teal-200'
    : 'bg-sky-50 text-sky-700 ring-sky-200',
)
</script>

<template>
  <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div class="flex items-start justify-between gap-3">
      <div>
        <p class="text-sm text-slate-500">{{ account.alias }}</p>
        <p class="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
          {{ formatCents(account.balanceCents, account.currency) }}
        </p>
      </div>
      <span
        class="rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset"
        :class="currencyClasses"
      >
        {{ account.currency }}
      </span>
    </div>
    <p class="mt-3 text-xs text-slate-400">{{ maskAccount(account.number) }}</p>
  </article>
</template>
