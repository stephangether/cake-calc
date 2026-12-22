import { useState } from 'react'
import { loadProgress, saveProgress } from '../../domain/progress'

export function useProgress(cakeId: string) {
  const [done, setDone] = useState(() => new Set(loadProgress(cakeId)))

  const set = (next: Set<string>) => {
    setDone(next)
    saveProgress(cakeId, [...next])
  }
  const toggle = (key: string) => {
    const next = new Set(done)
    if (!next.delete(key)) next.add(key)
    set(next)
  }
  return { done, toggle, reset: () => set(new Set()) }
}
