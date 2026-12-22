import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { loadState, saveState } from '../domain/storage'
import type { AppState } from '../domain/types'
import { StoreContext, type StoreValue } from './useStore'

interface Store {
  state: AppState
  undo: { label: string; previous: AppState } | null
}

export function StoreProvider({ children, initialState }: { children: ReactNode; initialState?: AppState }) {
  const [{ state, undo }, setStore] = useState<Store>(() => ({ state: initialState ?? loadState(), undo: null }))

  useEffect(() => saveState(state), [state])

  const update = useCallback<StoreValue['update']>((fn, options) => {
    setStore(({ state: previous }) => {
      const draft = structuredClone(previous)
      fn(draft)
      if (options?.markDirty !== false) draft.dirty = true
      return { state: draft, undo: options?.undo ? { label: options.undo, previous } : null }
    })
  }, [])
  const restore = useCallback(() => setStore((s) => (s.undo ? { state: s.undo.previous, undo: null } : s)), [])
  const dismissUndo = useCallback(() => setStore((s) => ({ ...s, undo: null })), [])

  const value = useMemo(() => ({ state, update, undo, restore, dismissUndo }), [state, update, undo, restore, dismissUndo])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
