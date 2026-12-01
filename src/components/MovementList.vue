<script setup lang="ts">
import { formatCents, maskAccount } from '@/lib/money'
import { formatDate } from '@/lib/dates'
import type { Account, Movement } from '@/types'

const props = defineProps<{
  movements: Movement[]
  accounts: Account[]
  compact?: boolean
}>()

defineEmits<{ select: [movement: Movement] }>()

function accountLabel(accountId: string) {
  const account = props.accounts.find((item) => item.id === accountId)
  return account ? `${account.alias} · ${maskAccount(account.number)}` : 'Cuenta'
}
</script>

<template>
  <ul class="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
    <li v-for="movement in movements" :key="movement.id">
      <button
        type="button"
        class="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition hover:bg-slate-50"
        @click="$emit('select', movement)"
      >
        <div class="min-w-0">
          <p class="truncate text-sm font-medium text-slate-900">{{ movement.concept }}</p>
          <p class="mt-0.5 text-xs text-slate-500">
            {{ formatDate(movement.date) }} · {{ movement.category }}
            <template v-if="!compact"> · {{ accountLabel(movement.accountId) }}</template>
          </p>
        </div>

        <div class="shrink-0 text-right">
          <p
            class="text-sm font-semibold tabular-nums"
            :class="movement.amountCents < 0 ? 'text-slate-700' : 'text-emerald-600'"
          >
            {{ movement.amountCents > 0 ? '+' : '' }}{{ formatCents(movement.amountCents, movement.currency) }}
          </p>
          <p class="mt-0.5 text-xs text-slate-400">
            {{ movement.type === 'abono' ? 'Abono' : 'Cargo' }}
          </p>
        </div>
      </button>
    </li>
  </ul>
</template>
