export type Currency = 'PEN' | 'USD'
export type Role = 'client' | 'analyst' | 'admin'
export type MovementType = 'cargo' | 'abono'
export type TransferStatus = 'pending' | 'completed' | 'rejected'

export interface Account {
  id: string
  ownerId: string
  alias: string
  number: string
  currency: Currency
  balanceCents: number
  createdAt?: Date
}

export interface DirectoryEntry {
  number: string
  ownerId: string
  accountId: string
  holderName: string
  currency: Currency
}

export interface Movement {
  id: string
  ownerId: string
  accountId: string
  transferId: string | null
  date: Date
  concept: string
  amountCents: number
  type: MovementType
  category: string
  currency: Currency
}

export interface Transfer {
  id: string
  ownerId: string
  fromOwnerId: string
  fromAccountId: string
  toOwnerId: string
  toAccountId: string
  amountCents: number
  currency: Currency
  concept: string
  status: TransferStatus
  createdAt: Date
  completedAt: Date | null
  reviewedBy: string | null
  reviewedAt: Date | null
  rejectionReason: string | null
  fromLabel: string
  toLabel: string
}
