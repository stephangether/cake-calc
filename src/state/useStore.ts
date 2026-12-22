import { createContext, useContext } from 'react'
import type { AppState } from '../domain/types'

export type Updater = (draft: AppState) => void

export interface StoreValue {
  state: AppState
  /**
   * Ändert den Zustand über einen Entwurf (wird vorher geklont).
   * `markDirty: false` für reine Auswahl-/Ansichtsänderungen, die keine Sicherung erfordern.
   * `undo`: Meldung zum Rückgängigmachen (für Löschungen). Die nächste Änderung verwirft sie.
   */
  update: (fn: Updater, options?: { markDirty?: boolean; undo?: string }) => void
  /** Meldung der letzten Änderung, die sich zurücknehmen lässt */
  undo: { label: string } | null
  restore: () => void
  dismissUndo: () => void
}

export const StoreContext = createContext<StoreValue | null>(null)

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore muss innerhalb von <StoreProvider> verwendet werden')
  return ctx
}
