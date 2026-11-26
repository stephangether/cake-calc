import type { Unit } from './types'

const LOCALE = 'de-AT'

/** Liest Zahlen tolerant ein – auch mit Dezimalkomma. Ungültiges wird 0. */
export function parseNumber(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0
  const n = Number.parseFloat(String(value ?? '').trim().replace(/\s/g, '').replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}

const safe = (n: number) => (Number.isFinite(n) ? n : 0)

export const formatEuro = (n: number) =>
  safe(n).toLocaleString(LOCALE, { style: 'currency', currency: 'EUR' })

export const formatNumber = (n: number, maxDecimals = 0) =>
  safe(n).toLocaleString(LOCALE, { maximumFractionDigits: maxDecimals })

/** Menge mit Einheit; Stück und kleine Mengen mit einer Nachkommastelle. */
export const formatAmount = (n: number, unit: Unit) =>
  `${formatNumber(n, unit === 'Stk' || n < 10 ? 1 : 0)} ${unit}`

/** Darstellung im Eingabefeld (ohne Tausenderpunkte, mit Dezimalkomma). */
export const formatInput = (n: number) => (Number.isFinite(n) ? String(n).replace('.', ',') : '')

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString(LOCALE, { dateStyle: 'medium', timeStyle: 'short' })
