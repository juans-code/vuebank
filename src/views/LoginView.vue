<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { firebaseConfigured } from '@/firebase'
import { mensajeError } from '@/lib/errors'
import { toast } from '@/lib/toasts'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const loading = ref(false)
const errorMessage = ref('')

const idleMessage = computed(() =>
  route.query.reason === 'idle' ? 'Cerramos tu sesión por inactividad.' : '',
)

const redirect = computed(() => {
  const value = route.query.redirect
  return typeof value === 'string' && value.startsWith('/') ? value : '/'
})

const demoUsers = [
  { email: 'cliente1@vuebank.pe', role: 'Cliente' },
  { email: 'cliente2@vuebank.pe', role: 'Cliente' },
  { email: 'analista@vuebank.pe', role: 'Analista' },
  { email: 'admin@vuebank.pe', role: 'Admin (solo demo)' },
]

function usarDemo(correo: string) {
  email.value = correo
  password.value = 'VueBank2026!'
  errorMessage.value = ''
}

async function submit() {
  errorMessage.value = ''

  if (!email.value.trim() || !password.value) {
    errorMessage.value = 'Completa tu correo y contraseña.'
    return
  }

  loading.value = true
  try {
    await auth.login(email.value.trim(), password.value)
    toast(`Bienvenido, ${auth.displayName || 'cliente'}.`)
    await router.push(redirect.value)
  } catch (error) {
    errorMessage.value = mensajeError(error)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="w-full">
    <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div class="flex items-center gap-3">
        <span class="grid h-11 w-11 place-items-center rounded-xl bg-teal-600 text-lg font-bold text-white">
          V
        </span>
        <div>
          <h1 class="text-2xl font-semibold text-slate-900">VueBank</h1>
          <p class="text-sm text-slate-500">Banca por internet</p>
        </div>
      </div>

      <div
        v-if="!firebaseConfigured"
        class="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
      >
        <p class="font-semibold">Falta configurar Firebase</p>
        <p class="mt-1">
          Completa las variables <code class="rounded bg-amber-100 px-1">VITE_FIREBASE_*</code> en
          <code class="rounded bg-amber-100 px-1">.env.development</code> y reinicia el servidor.
        </p>
      </div>

      <p
        v-if="idleMessage"
        class="mt-5 rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900"
      >
        {{ idleMessage }}
      </p>

      <form class="mt-6 flex flex-col gap-4" @submit.prevent="submit">
        <label class="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Correo
          <input
            v-model="email"
            type="email"
            autocomplete="email"
            required
            placeholder="cliente1@vuebank.pe"
            class="rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-teal-500"
          />
        </label>

        <label class="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Contraseña
          <div class="relative">
            <input
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password"
              required
              placeholder="••••••••"
              class="w-full rounded-lg border border-slate-300 px-3 py-2.5 pr-20 font-normal outline-none focus:border-teal-500"
            />
            <button
              type="button"
              class="absolute inset-y-0 right-2 my-auto h-7 rounded-md px-2 text-xs text-slate-500 hover:bg-slate-100"
              @click="showPassword = !showPassword"
            >
              {{ showPassword ? 'Ocultar' : 'Ver' }}
            </button>
          </div>
        </label>

        <p v-if="errorMessage" class="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">
          {{ errorMessage }}
        </p>

        <button
          type="submit"
          class="rounded-lg bg-teal-600 px-4 py-2.5 font-medium text-white transition hover:bg-teal-700 disabled:opacity-50"
          :disabled="loading"
        >
          {{ loading ? 'Ingresando…' : 'Ingresar' }}
        </button>
      </form>

      <p class="mt-4 text-sm text-slate-500">
        ¿No tienes cuenta?
        <RouterLink to="/registro" class="font-medium text-teal-700 hover:underline">
          Regístrate
        </RouterLink>
      </p>

      <div class="mt-6 rounded-xl bg-slate-50 p-4">
        <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Usuarios de prueba
        </p>
        <p class="mt-1 text-xs text-slate-500">Contraseña: VueBank2026!</p>
        <ul class="mt-3 space-y-2">
          <li v-for="user in demoUsers" :key="user.email" class="flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="truncate text-sm text-slate-700">{{ user.email }}</p>
              <p class="text-xs text-slate-400">{{ user.role }}</p>
            </div>
            <button
              type="button"
              class="shrink-0 rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-600 hover:bg-white"
              @click="usarDemo(user.email)"
            >
              Usar
            </button>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>
