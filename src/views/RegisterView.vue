<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { mensajeError } from '@/lib/errors'
import { toast } from '@/lib/toasts'
import { firebaseConfigured } from '@/firebase'

const auth = useAuthStore()
const router = useRouter()

const name = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const loading = ref(false)
const errorMessage = ref('')

async function submit() {
  errorMessage.value = ''

  if (name.value.trim().length < 2) {
    errorMessage.value = 'Escribe tu nombre.'
    return
  }
  if (password.value.length < 6) {
    errorMessage.value = 'La contraseña debe tener al menos 6 caracteres.'
    return
  }
  if (password.value !== confirmPassword.value) {
    errorMessage.value = 'Las contraseñas no coinciden.'
    return
  }

  loading.value = true
  try {
    await auth.register(name.value.trim(), email.value.trim(), password.value)
    toast('Tu cuenta fue creada. Bienvenido a VueBank.')
    await router.push({ name: 'dashboard' })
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
      <h1 class="text-2xl font-semibold text-slate-900">Crear cuenta</h1>
      <p class="mt-1 text-sm text-slate-500">
        Regístrate con correo y contraseña. Para la demo bancaria usa los usuarios de prueba del
        README.
      </p>

      <div
        v-if="!firebaseConfigured"
        class="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
      >
        Falta configurar Firebase en <code class="rounded bg-amber-100 px-1">.env.development</code>.
      </div>

      <form class="mt-6 flex flex-col gap-4" @submit.prevent="submit">
        <label class="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Nombre
          <input
            v-model="name"
            type="text"
            autocomplete="name"
            required
            minlength="2"
            maxlength="60"
            class="rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-teal-500"
          />
        </label>

        <label class="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Correo
          <input
            v-model="email"
            type="email"
            autocomplete="email"
            required
            class="rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-teal-500"
          />
        </label>

        <label class="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Contraseña
          <input
            v-model="password"
            type="password"
            autocomplete="new-password"
            required
            minlength="6"
            class="rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-teal-500"
          />
        </label>

        <label class="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Repite la contraseña
          <input
            v-model="confirmPassword"
            type="password"
            autocomplete="new-password"
            required
            minlength="6"
            class="rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-teal-500"
          />
        </label>

        <p v-if="errorMessage" class="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">
          {{ errorMessage }}
        </p>

        <button
          type="submit"
          class="rounded-lg bg-teal-600 px-4 py-2.5 font-medium text-white transition hover:bg-teal-700 disabled:opacity-50"
          :disabled="loading"
        >
          {{ loading ? 'Creando cuenta…' : 'Crear cuenta' }}
        </button>
      </form>

      <p class="mt-4 text-sm text-slate-500">
        ¿Ya tienes cuenta?
        <RouterLink to="/login" class="font-medium text-teal-700 hover:underline">
          Inicia sesión
        </RouterLink>
      </p>

      <p class="mt-6 rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
        Un usuario recién registrado no tiene cuentas bancarias asignadas. Las cuentas y movimientos
        se crean con el script de seed para los usuarios de prueba.
      </p>
    </div>
  </section>
</template>
