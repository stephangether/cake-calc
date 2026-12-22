import { useEffect } from 'react'
import { useStore } from '../state/useStore'

/** Kurze Meldung nach dem Löschen, mit der Möglichkeit, es zurückzunehmen. */
export function UndoToast() {
  const { undo, restore, dismissUndo } = useStore()
  useEffect(() => {
    if (!undo) return
    const t = setTimeout(dismissUndo, 10_000)
    return () => clearTimeout(t)
  }, [undo, dismissUndo])

  return (
    <div className="toast-area" aria-live="polite">
      {undo && (
        <div className="toast">
          <span>{undo.label}</span>
          <button type="button" onClick={restore}>Rückgängig</button>
        </div>
      )}
    </div>
  )
}
