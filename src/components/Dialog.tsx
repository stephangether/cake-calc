import { useEffect, useRef, type ReactNode } from 'react'

interface Props {
  label: string
  onClose: () => void
  /** Esc bzw. Zurück-Geste; Standard: schließen */
  onCancel?: () => void
  children: ReactNode
}

/** Modaler Dialog; offen, solange er gerendert wird. */
export function Dialog({ label, onClose, onCancel = onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    if (el.showModal) el.showModal()
    else el.setAttribute('open', '') // jsdom und sehr alte Browser
  }, [])

  return (
    <dialog ref={dialog} className="dialog" aria-label={label}
      onClose={onClose} // falls der Browser trotz preventDefault schließt
      onCancel={(e) => {
        e.preventDefault()
        onCancel()
      }}>
      <div className="dialog-body">{children}</div>
    </dialog>
  )
}
