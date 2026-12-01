import {
  collection,
  doc,
  getDoc,
  increment,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'
import { auth, db } from '@/firebase'
import { toAccount, toDirectoryEntry, toTransfer } from './firestore-mappers'
import { maskAccount, thresholdCents } from './money'
import type { Account, Currency, DirectoryEntry, TransferStatus } from '@/types'

export interface TransferDestination {
  accountId: string
  ownerId: string
  currency: Currency
  label: string
}

export interface CreateTransferInput {
  from: Account
  to: TransferDestination
  amountCents: number
  concept: string
}

export interface CreateTransferResult {
  id: string
  status: Extract<TransferStatus, 'pending' | 'completed'>
}

function currentUid(): string {
  const uid = auth.currentUser?.uid
  if (!uid) throw new Error('Tu sesión expiró. Vuelve a iniciar sesión.')
  return uid
}

export async function getDirectoryEntry(number: string): Promise<DirectoryEntry | null> {
  const normalized = number.replace(/\D/g, '')
  if (!normalized) return null

  const snapshot = await getDoc(doc(db, 'accountDirectory', normalized))
  return snapshot.exists() ? toDirectoryEntry(snapshot.id, snapshot.data()) : null
}

function movementData(
  transferId: string,
  ownerId: string,
  accountId: string,
  concept: string,
  amountCents: number,
  type: 'cargo' | 'abono',
  currency: Currency,
) {
  return {
    ownerId,
    accountId,
    transferId,
    date: serverTimestamp(),
    concept,
    amountCents,
    type,
    category: 'Transferencias',
    currency,
  }
}

export async function createTransfer(input: CreateTransferInput): Promise<CreateTransferResult> {
  const uid = currentUid()
  const { from, to, amountCents } = input

  if (amountCents <= 0) throw new Error('El monto debe ser mayor que 0.')
  if (from.currency !== to.currency) throw new Error('Las cuentas deben tener la misma moneda.')
  if (from.id === to.accountId) throw new Error('La cuenta destino debe ser distinta a la de origen.')
  if (amountCents > from.balanceCents) throw new Error('El monto supera el saldo disponible.')

  const concept = (input.concept.trim() || 'Transferencia').slice(0, 80)
  const transferRef = doc(collection(db, 'transfers'))
  const status: CreateTransferResult['status'] =
    amountCents > thresholdCents(from.currency) ? 'pending' : 'completed'

  const common = {
    ownerId: uid,
    fromOwnerId: uid,
    fromAccountId: from.id,
    toOwnerId: to.ownerId,
    toAccountId: to.accountId,
    amountCents,
    currency: from.currency,
    concept,
    fromLabel: `${from.alias} · ${maskAccount(from.number)}`,
    toLabel: to.label.slice(0, 100),
    createdAt: serverTimestamp(),
  }

  if (status === 'pending') {
    await setDoc(transferRef, { ...common, status: 'pending' })
    return { id: transferRef.id, status }
  }

  await runTransaction(db, async (transaction) => {
    const originRef = doc(db, 'accounts', from.id)
    const destinationRef = doc(db, 'accounts', to.accountId)

    const originSnapshot = await transaction.get(originRef)
    if (!originSnapshot.exists()) throw new Error('La cuenta de origen ya no existe.')

    const origin = toAccount(originSnapshot.id, originSnapshot.data())
    if (origin.ownerId !== uid) throw new Error('La cuenta de origen no te pertenece.')
    if (origin.currency !== to.currency) throw new Error('Las cuentas no tienen la misma moneda.')
    if (origin.balanceCents < amountCents) throw new Error('El monto supera el saldo disponible.')

    // Si el destino es del mismo usuario, lo leemos para validar el saldo.
    // Si es de un tercero, no podemos leerlo por reglas: actualizamos con
    // increment() y las reglas verifican que el movimiento sea consistente.
    const destination =
      to.ownerId === uid
        ? await transaction.get(destinationRef).then((snapshot) => {
            if (!snapshot.exists()) throw new Error('La cuenta destino ya no existe.')
            return toAccount(snapshot.id, snapshot.data())
          })
        : null

    if (destination) {
      if (destination.ownerId !== to.ownerId) throw new Error('La cuenta destino cambió de dueño.')
      if (destination.currency !== to.currency) throw new Error('La cuenta destino cambió de moneda.')
    }

    transaction.set(transferRef, {
      ...common,
      status: 'completed',
      completedAt: serverTimestamp(),
    })

    transaction.update(originRef, {
      balanceCents: origin.balanceCents - amountCents,
      lastTransferId: transferRef.id,
      updatedAt: serverTimestamp(),
    })

    transaction.update(destinationRef, {
      balanceCents: destination
        ? destination.balanceCents + amountCents
        : increment(amountCents),
      lastTransferId: transferRef.id,
      updatedAt: serverTimestamp(),
    })

    transaction.set(
      doc(db, 'transactions', `${transferRef.id}-cargo`),
      movementData(
        transferRef.id,
        uid,
        origin.id,
        `Transferencia a ${to.label}`.slice(0, 120),
        -amountCents,
        'cargo',
        origin.currency,
      ),
    )

    transaction.set(
      doc(db, 'transactions', `${transferRef.id}-abono`),
      movementData(
        transferRef.id,
        to.ownerId,
        to.accountId,
        `Transferencia de ${common.fromLabel}`.slice(0, 120),
        amountCents,
        'abono',
        to.currency,
      ),
    )
  })

  return { id: transferRef.id, status }
}

export async function approveTransfer(id: string): Promise<{ status: 'completed' | 'rejected' }> {
  const uid = currentUid()
  const transferRef = doc(db, 'transfers', id)

  return runTransaction(db, async (transaction) => {
    const transferSnapshot = await transaction.get(transferRef)
    if (!transferSnapshot.exists()) throw new Error('La transferencia no existe.')

    const transfer = toTransfer(transferSnapshot.id, transferSnapshot.data())
    if (transfer.status !== 'pending') {
      throw new Error('La transferencia ya fue revisada.')
    }

    const originRef = doc(db, 'accounts', transfer.fromAccountId)
    const destinationRef = doc(db, 'accounts', transfer.toAccountId)
    const originSnapshot = await transaction.get(originRef)
    const destinationSnapshot = await transaction.get(destinationRef)

    if (!originSnapshot.exists() || !destinationSnapshot.exists()) {
      throw new Error('Una de las cuentas de la transferencia ya no existe.')
    }

    const origin = toAccount(originSnapshot.id, originSnapshot.data())
    const destination = toAccount(destinationSnapshot.id, destinationSnapshot.data())

    if (origin.balanceCents < transfer.amountCents) {
      transaction.update(transferRef, {
        status: 'rejected',
        reviewedBy: uid,
        reviewedAt: serverTimestamp(),
        rejectionReason: 'Saldo insuficiente al momento de aprobar la transferencia.',
      })
      return { status: 'rejected' as const }
    }

    transaction.update(transferRef, {
      status: 'completed',
      reviewedBy: uid,
      reviewedAt: serverTimestamp(),
      completedAt: serverTimestamp(),
    })

    transaction.update(originRef, {
      balanceCents: origin.balanceCents - transfer.amountCents,
      lastTransferId: transfer.id,
      updatedAt: serverTimestamp(),
    })

    transaction.update(destinationRef, {
      balanceCents: destination.balanceCents + transfer.amountCents,
      lastTransferId: transfer.id,
      updatedAt: serverTimestamp(),
    })

    transaction.set(
      doc(db, 'transactions', `${transfer.id}-cargo`),
      movementData(
        transfer.id,
        transfer.fromOwnerId,
        transfer.fromAccountId,
        `Transferencia a ${transfer.toLabel}`.slice(0, 120),
        -transfer.amountCents,
        'cargo',
        transfer.currency,
      ),
    )

    transaction.set(
      doc(db, 'transactions', `${transfer.id}-abono`),
      movementData(
        transfer.id,
        transfer.toOwnerId,
        transfer.toAccountId,
        `Transferencia de ${transfer.fromLabel}`.slice(0, 120),
        transfer.amountCents,
        'abono',
        transfer.currency,
      ),
    )

    return { status: 'completed' as const }
  })
}

export async function rejectTransfer(id: string, reason?: string) {
  const uid = currentUid()
  const cleanReason = (reason?.trim() || 'Rechazada por el analista.').slice(0, 200)

  await updateDoc(doc(db, 'transfers', id), {
    status: 'rejected',
    reviewedBy: uid,
    reviewedAt: serverTimestamp(),
    rejectionReason: cleanReason,
  })
}
