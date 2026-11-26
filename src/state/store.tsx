import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { loadState, saveState } from '../domain/storage'
import type { AppState } from '../domain/types'
import { StoreContext, type StoreValue } from './useStore'

export function StoreProvider({ children, initialState }: { children: ReactNode; initialState?: AppState }) {
  const [state, setState] = useState<AppState>(() => initialState ?? loadState())

  useEffect(() => saveState(state), [state])

  const update = useCallback<StoreValue['update']>((fn, options) => {
    setState((prev) => {
      const draft = structuredClone(prev)
      fn(draft)
      if (options?.markDirty !== false) draft.dirty = true
      return draft
    })
  }, [])

  const value = useMemo(() => ({ state, update }), [state, update])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
