import type { DocumentData } from 'firebase/firestore'
import { asDate } from './dates'
import type { Account, Currency, DirectoryEntry, Movement, MovementType, Transfer, TransferStatus } from '@/types'

function currency(value: unknown): Currency {
  return value === 'USD' ? 'USD' : 'PEN'
}

function status(value: unknown): TransferStatus {
  return value === 'completed' || value === 'rejected' ? value : 'pending'
}

function movementType(value: unknown): MovementType {
  return value === 'abono' ? 'abono' : 'cargo'
}

export function toAccount(id: string, data: DocumentData): Account {
  return {
    id,
    ownerId: String(data.ownerId ?? ''),
    alias: String(data.alias ?? 'Cuenta'),
    number: String(data.number ?? ''),
    currency: currency(data.currency),
    balanceCents: Number(data.balanceCents ?? 0),
    createdAt: data.createdAt ? asDate(data.createdAt) : undefined,
  }
}

export function toDirectoryEntry(number: string, data: DocumentData): DirectoryEntry {
  return {
    number,
    ownerId: String(data.ownerId ?? ''),
    accountId: String(data.accountId ?? ''),
    holderName: String(data.holderName ?? ''),
    currency: currency(data.currency),
  }
}

export function toMovement(id: string, data: DocumentData): Movement {
  return {
    id,
    ownerId: String(data.ownerId ?? ''),
    accountId: String(data.accountId ?? ''),
    transferId: data.transferId ? String(data.transferId) : null,
    date: asDate(data.date),
    concept: String(data.concept ?? 'Movimiento'),
    amountCents: Number(data.amountCents ?? 0),
    type: movementType(data.type),
    category: String(data.category ?? 'Varios'),
    currency: currency(data.currency),
  }
}

export function toTransfer(id: string, data: DocumentData): Transfer {
  return {
    id,
    ownerId: String(data.ownerId ?? ''),
    fromOwnerId: String(data.fromOwnerId ?? ''),
    fromAccountId: String(data.fromAccountId ?? ''),
    toOwnerId: String(data.toOwnerId ?? ''),
    toAccountId: String(data.toAccountId ?? ''),
    amountCents: Number(data.amountCents ?? 0),
    currency: currency(data.currency),
    concept: String(data.concept ?? 'Transferencia'),
    status: status(data.status),
    createdAt: asDate(data.createdAt),
    completedAt: data.completedAt ? asDate(data.completedAt) : null,
    reviewedBy: data.reviewedBy ? String(data.reviewedBy) : null,
    reviewedAt: data.reviewedAt ? asDate(data.reviewedAt) : null,
    rejectionReason: data.rejectionReason ? String(data.rejectionReason) : null,
    fromLabel: String(data.fromLabel ?? ''),
    toLabel: String(data.toLabel ?? ''),
  }
}
