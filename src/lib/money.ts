import type { Currency } from '@/types'

export const CURRENCY_SYMBOL: Record<Currency, string> = {
  PEN: 'S/',
  USD: 'US$',
}

/**
 * Convierte un texto escrito por la persona a céntimos enteros.
 * Acepta coma o punto decimal y como máximo dos decimales.
 * Devuelve null si el formato no es válido.
 */
export function parseAmountToCents(input: string): number | null {
  const value = input.trim()
  const match = value.match(/^(\d{1,9})(?:[.,](\d{1,2}))?$/)
  if (!match) return null

  const enteros = Number(match[1])
  const decimales = (match[2] ?? '').padEnd(2, '0')
  return enteros * 100 + Number(decimales)
}

/** Muestra céntimos como S/ 1,234.56 o US$ 1,234.56. */
export function formatCents(cents: number, currency: Currency): string {
  const sign = cents < 0 ? '−' : ''
  const number = new Intl.NumberFormat('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(cents) / 100)

  return `${sign}${CURRENCY_SYMBOL[currency]} ${number}`
}

/** Solo el número, sin símbolo, para inputs o cálculos. */
export function centsToPlain(cents: number): string {
  return (Math.abs(cents) / 100).toFixed(2)
}

export function maskAccount(number: string): string {
  const digits = number.replace(/\D/g, '')
  return `****${digits.slice(-4)}`
}

export function normalizeAccountNumber(number: string): string {
  return number.replace(/\D/g, '')
}

export function thresholdCents(currency: Currency): number {
  return currency === 'PEN' ? 500_000 : 150_000
}
