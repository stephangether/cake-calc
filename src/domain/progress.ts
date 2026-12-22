/**
 * Häkchen im Backplan. Arbeitsstand dieses Geräts – bewusst nicht Teil der Daten und Sicherungen.
 */
import { isRecord } from './normalize'

export const PROGRESS_KEY = 'tortenrechner-backplan'

type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>

function readAll(storage: KeyValueStorage): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(storage.getItem(PROGRESS_KEY) ?? '{}')
    return isRecord(value) ? value : {}
  } catch {
    return {}
  }
}

export function loadProgress(cakeId: string, storage: KeyValueStorage = localStorage): string[] {
  const keys = readAll(storage)[cakeId]
  return Array.isArray(keys) ? keys.map(String) : []
}

export function saveProgress(cakeId: string, keys: string[], storage: KeyValueStorage = localStorage) {
  try {
    const all = readAll(storage)
    if (keys.length) all[cakeId] = keys
    else delete all[cakeId]
    storage.setItem(PROGRESS_KEY, JSON.stringify(all))
  } catch {
    /* Speicher voll oder gesperrt – Häkchen gelten dann nur bis zum Verlassen */
  }
}
