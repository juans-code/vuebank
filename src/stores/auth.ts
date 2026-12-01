import {
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { auth, db } from '@/firebase'
import type { Role } from '@/types'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const role = ref<Role>('client')
  const displayName = ref('')
  const email = ref('')
  const ready = ref(false)

  let initPromise: Promise<void> | null = null

  const isAuthenticated = computed(() => user.value !== null)
  const roleLabel = computed(() =>
    role.value === 'analyst' ? 'Analista' : role.value === 'admin' ? 'Admin' : 'Cliente',
  )

  async function loadProfile(current: User) {
    const token = await current.getIdTokenResult()
    const claim = token.claims.role

    role.value = claim === 'analyst' || claim === 'admin' ? claim : 'client'
    displayName.value =
      current.displayName?.trim() || current.email?.split('@')[0] || 'Usuario'
    email.value = current.email ?? ''
  }

  function init(): Promise<void> {
    if (initPromise) return initPromise

    initPromise = new Promise<void>((resolve) => {
      let settled = false
      let timer: number | undefined

      const finish = () => {
        if (settled) return
        settled = true
        if (timer) window.clearTimeout(timer)
        ready.value = true
        resolve()
      }

      timer = window.setTimeout(finish, 2_500)

      void (async () => {
        try {
          await setPersistence(auth, browserSessionPersistence)
        } catch (error) {
          console.warn('[VueBank] No se pudo configurar la persistencia de sesión:', error)
        }

        onAuthStateChanged(
          auth,
          async (current) => {
            user.value = current

            if (current) {
              try {
                await loadProfile(current)
              } catch (error) {
                console.warn('[VueBank] No se pudieron leer los claims del token:', error)
                role.value = 'client'
              }
            } else {
              role.value = 'client'
              displayName.value = ''
              email.value = ''
            }

            finish()
          },
          (error) => {
            console.error('[VueBank] Error de autenticación:', error)
            finish()
          },
        )
      })()
    })

    return initPromise
  }

  async function login(correo: string, password: string) {
    await setPersistence(auth, browserSessionPersistence)
    const credential = await signInWithEmailAndPassword(auth, correo, password)

    user.value = credential.user
    await loadProfile(credential.user).catch(() => {
      role.value = 'client'
    })
  }

  async function register(nombre: string, correo: string, password: string) {
    await setPersistence(auth, browserSessionPersistence)
    const credential = await createUserWithEmailAndPassword(auth, correo, password)

    await updateProfile(credential.user, { displayName: nombre })
    await setDoc(doc(db, 'users', credential.user.uid), {
      displayName: nombre,
      email: correo,
      createdAt: serverTimestamp(),
    })

    user.value = credential.user
    role.value = 'client'
    displayName.value = nombre
    email.value = correo
  }

  async function logout() {
    try {
      await signOut(auth)
    } finally {
      user.value = null
      role.value = 'client'
      displayName.value = ''
      email.value = ''
    }
  }

  return {
    user,
    role,
    displayName,
    email,
    ready,
    isAuthenticated,
    roleLabel,
    init,
    login,
    register,
    logout,
  }
})
