import { onMounted, onUnmounted, ref } from 'vue'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { db } from '@/firebase'
import { toAccount } from '@/lib/firestore-mappers'
import { useAuthStore } from '@/stores/auth'
import type { Account } from '@/types'

export function useAccounts() {
  const auth = useAuthStore()
  const accounts = ref<Account[]>([])
  const loading = ref(true)
  const error = ref<Error | null>(null)

  let unsubscribe: (() => void) | null = null

  onMounted(() => {
    const current = auth.user
    if (!current) {
      loading.value = false
      return
    }

    const accountsQuery = query(
      collection(db, 'accounts'),
      where('ownerId', '==', current.uid),
    )

    unsubscribe = onSnapshot(
      accountsQuery,
      (snapshot) => {
        accounts.value = snapshot.docs
          .map((item) => toAccount(item.id, item.data()))
          .sort((a, b) => a.currency.localeCompare(b.currency))
        loading.value = false
        error.value = null
      },
      (cause) => {
        error.value = cause instanceof Error ? cause : new Error('No pudimos cargar tus cuentas.')
        loading.value = false
      },
    )
  })

  onUnmounted(() => unsubscribe?.())

  return { accounts, loading, error }
}
