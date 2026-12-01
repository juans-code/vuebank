<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { reportar } from '@/lib/errors'

const auth = useAuthStore()
const router = useRouter()

const links = computed(() => {
  const base = [
    { to: '/', label: 'Inicio' },
    { to: '/movimientos', label: 'Movimientos' },
    { to: '/transferir', label: 'Transferir' },
    { to: '/tipo-cambio', label: 'Tipo de cambio' },
  ]

  if (auth.role === 'analyst') {
    base.push({ to: '/approvals', label: 'Aprobaciones' })
  }

  return base
})

async function salir() {
  try {
    await auth.logout()
    await router.push({ name: 'login' })
  } catch (error) {
    reportar(error, 'logout')
  }
}
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
    <div class="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 sm:px-6">
      <RouterLink to="/" class="flex items-center gap-2 text-lg font-bold text-teal-700">
        <span class="grid h-8 w-8 place-items-center rounded-lg bg-teal-600 text-white">V</span>
        VueBank
      </RouterLink>

      <nav class="order-3 flex w-full flex-wrap gap-1 text-sm sm:order-none sm:w-auto sm:flex-1">
        <RouterLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="rounded-lg px-3 py-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          active-class="bg-teal-50 font-medium text-teal-700"
          exact-active-class="bg-teal-50 font-medium text-teal-700"
        >
          {{ link.label }}
        </RouterLink>
      </nav>

      <div class="flex items-center gap-3 text-sm">
        <div class="hidden text-right sm:block">
          <p class="font-medium text-slate-800">{{ auth.displayName || 'Usuario' }}</p>
          <p class="text-xs text-slate-500">{{ auth.roleLabel }}</p>
        </div>
        <button
          type="button"
          class="rounded-lg border border-slate-300 px-3 py-1.5 text-slate-700 transition hover:bg-slate-50"
          @click="salir"
        >
          Salir
        </button>
      </div>
    </div>
  </header>
</template>
