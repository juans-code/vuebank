import { onUnmounted, ref } from 'vue'
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore'
import { db } from '@/firebase'
import { toTransfer } from '@/lib/firestore-mappers'
import type { Transfer } from '@/types'

export function usePendingTransfers() {
  const transfers = ref<Transfer[]>([])
  const loading = ref(true)
  const error = ref<Error | null>(null)

  const pendingQuery = query(
    collection(db, 'transfers'),
    where('status', '==', 'pending'),
    orderBy('createdAt', 'desc'),
  )

  const unsubscribe = onSnapshot(
    pendingQuery,
    (snapshot) => {
      transfers.value = snapshot.docs.map((item) => toTransfer(item.id, item.data()))
      loading.value = false
      error.value = null
    },
    (cause) => {
      error.value =
        cause instanceof Error ? cause : new Error('No pudimos cargar las transferencias pendientes.')
      loading.value = false
    },
  )

  onUnmounted(() => unsubscribe())

  return { transfers, loading, error }
}
