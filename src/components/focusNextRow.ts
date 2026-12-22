import type { KeyboardEvent } from 'react'

/**
 * Enter springt in einer Tabelle in dasselbe Feld der nächsten Zeile (Umschalt+Enter: zurück).
 * Gibt `true` zurück, wenn Enter nach der letzten Zeile gedrückt wurde.
 */
export function focusNextRow(e: KeyboardEvent<HTMLElement>): boolean {
  const target = e.target
  if (e.key !== 'Enter' || e.nativeEvent.isComposing || !(target instanceof HTMLInputElement)) return false
  const cell = target.closest('td')
  const row = cell?.parentElement
  if (!cell || !row) return false
  e.preventDefault()
  const column = [...row.children].indexOf(cell)
  let next = e.shiftKey ? row.previousElementSibling : row.nextElementSibling
  while (next) {
    const input = next.children[column]?.querySelector('input')
    if (input) {
      input.focus()
      input.select()
      return false
    }
    next = e.shiftKey ? next.previousElementSibling : next.nextElementSibling
  }
  return !e.shiftKey
}
