import { isRecord, migrateV1, normalizeState } from './normalize'
import { createSeedData } from './seed'
import type { AppState } from './types'

export const STORAGE_KEY = 'tortenrechner-v3'
/** frühere Versionen – werden nur gelesen, nie gelöscht */
export const LEGACY_KEYS = { v2: 'tortenrechner-v2', v1: 'tortenrechner-v1' } as const

type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>

function defaultStorage(): KeyValueStorage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function read(storage: KeyValueStorage | null, key: string): unknown {
  try {
    const text = storage?.getItem(key)
    return text ? JSON.parse(text) : null
  } catch {
    return null
  }
}

/** Lädt den Zustand; übernimmt Daten älterer Versionen, sonst Beispieldaten. */
export function loadState(storage = defaultStorage()): AppState {
  const current = read(storage, STORAGE_KEY)
  if (isRecord(current)) return normalizeState(current)

  const v2 = read(storage, LEGACY_KEYS.v2)
  if (isRecord(v2) && Array.isArray(v2.cakes)) return normalizeState({ ...v2, dirty: true })

  const v1 = read(storage, LEGACY_KEYS.v1)
  if (isRecord(v1) && isRecord(v1.cur)) return normalizeState({ ...migrateV1(v1), dirty: true })

  return normalizeState({ ...createSeedData() })
}

export function saveState(state: AppState, storage = defaultStorage()) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* Speicher voll oder gesperrt – App funktioniert weiter, nur ohne Persistenz */
  }
}
