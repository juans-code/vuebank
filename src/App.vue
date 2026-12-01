<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import ToastHost from '@/components/ToastHost.vue'
import IdleWarning from '@/components/IdleWarning.vue'
import { useAuthStore } from '@/stores/auth'
import { useIdleTimeout } from '@/composables/useIdleTimeout'

const route = useRoute()
const auth = useAuthStore()
const idle = useIdleTimeout(() => auth.isAuthenticated)

const isAuthLayout = computed(() => route.meta.layout === 'auth')
</script>

<template>
  <div class="flex min-h-screen flex-col bg-slate-50 text-slate-800">
    <AppHeader v-if="!isAuthLayout" />

    <main
      class="mx-auto w-full flex-1 px-4 py-8 sm:px-6"
      :class="isAuthLayout ? 'flex max-w-md items-center' : 'max-w-5xl'"
    >
      <RouterView />
    </main>

    <footer v-if="!isAuthLayout" class="border-t border-slate-200 bg-white">
      <div
        class="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6"
      >
        <p>VueBank · Proyecto final de Vue 3 + TypeScript</p>
        <p>Datos de demostración. No es un banco real.</p>
      </div>
    </footer>

    <ToastHost />
    <IdleWarning
      v-if="idle.warning"
      :seconds-left="idle.secondsLeft"
      @stay="idle.stay"
      @logout="idle.logoutNow"
    />
  </div>
</template>
