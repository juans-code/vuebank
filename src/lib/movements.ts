import { getDocs, limit, orderBy, query, startAfter, Timestamp, where, type QueryConstraint, type QueryDocumentSnapshot, type DocumentData } from 'firebase/firestore'
import { collection } from 'firebase/firestore'
import { db } from '@/firebase'
import { toMovement } from '@/lib/firestore-mappers'
import type { Movement, MovementType } from '@/types'

export interface MovementFilters {
  ownerId: string
  accountIds: string[]
  type: MovementType | ''
  days: 7 | 30 | 90
  pageSize: number
  cursor?: QueryDocumentSnapshot<DocumentData> | null
}

export interface MovementPage {
  items: Movement[]
  last: QueryDocumentSnapshot<DocumentData> | null
  hasMore: boolean
}

export async function fetchMovements(filters: MovementFilters): Promise<MovementPage> {
  if (!filters.ownerId || filters.accountIds.length === 0) {
    return { items: [], last: null, hasMore: false }
  }

  const constraints: QueryConstraint[] = [
    where('ownerId', '==', filters.ownerId),
    where('accountId', 'in', filters.accountIds.slice(0, 30)),
  ]

  if (filters.type) constraints.push(where('type', '==', filters.type))

  const cutoff = Timestamp.fromDate(new Date(Date.now() - filters.days * 86_400_000))
  constraints.push(where('date', '>=', cutoff), orderBy('date', 'desc'))

  if (filters.cursor) constraints.push(startAfter(filters.cursor))
  constraints.push(limit(filters.pageSize + 1))

  const snapshot = await getDocs(query(collection(db, 'transactions'), ...constraints))
  const visible = snapshot.docs.slice(0, filters.pageSize)

  return {
    items: visible.map((item) => toMovement(item.id, item.data())),
    last: visible.at(-1) ?? null,
    hasMore: snapshot.docs.length > filters.pageSize,
  }
}

export async function fetchLatestMovements(ownerId: string, pageSize = 5): Promise<Movement[]> {
  const snapshot = await getDocs(
    query(
      collection(db, 'transactions'),
      where('ownerId', '==', ownerId),
      orderBy('date', 'desc'),
      limit(pageSize),
    ),
  )

  return snapshot.docs.map((item) => toMovement(item.id, item.data()))
}
