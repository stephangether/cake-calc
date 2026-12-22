import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { focusNextRow } from './focusNextRow'
import { IngredientPicker } from './IngredientPicker'
import { NumberInput } from './NumberInput'
import { addItems, moveItem } from '../domain/actions'
import { formatEuro } from '../domain/format'
import { indexById, ingredientCost } from '../domain/pricing'
import type { RecipeItem } from '../domain/types'
import { useStore } from '../state/useStore'

/** Schlüssel, der beim Verschieben mit der Zeile mitwandert (auch bei doppelten Zutaten). */
function rowKeys(items: RecipeItem[]) {
  const seen = new Map<string, number>()
  return items.map(({ ingredientId }) => {
    const n = seen.get(ingredientId) ?? 0
    seen.set(ingredientId, n + 1)
    return `${ingredientId}-${n}`
  })
}

interface Props {
  items: RecipeItem[]
  /** ändert die Zeilen; `undo` = Meldung zum Rückgängigmachen */
  onChange: (fn: (items: RecipeItem[]) => void, undo?: string) => void
  /** Hinweis bei leerer Liste */
  empty?: string
  /** weitere Schaltflächen neben „+ Zutaten“ */
  children?: ReactNode
}

/** Zutatentabelle eines Grundrezepts oder Stocks: Mengen erfassen, hinzufügen, umsortieren. */
export function ItemsTable({ items, onChange, empty, children }: Props) {
  const { state } = useStore()
  const ingredients = indexById(state.ingredients)
  const sorted = [...state.ingredients].sort((a, b) => a.name.localeCompare(b.name, 'de'))
  const [picking, setPicking] = useState(false)
  const [dragging, setDragging] = useState<number | null>(null)
  const body = useRef<HTMLTableSectionElement>(null)
  /** Zeile und Feld, das nach dem nächsten Rendern den Fokus bekommt */
  const focusNext = useRef<[row: number, selector: string] | null>(null)
  const stopDrag = useRef<() => void>(undefined)
  const keys = rowKeys(items)

  useEffect(() => {
    if (!focusNext.current) return
    const [row, selector] = focusNext.current
    focusNext.current = null
    const target = body.current?.children[row]?.querySelector<HTMLElement>(selector)
    target?.focus()
    if (target instanceof HTMLInputElement) target.select()
  })
  useEffect(() => () => stopDrag.current?.(), [])

  const move = (from: number, to: number) => onChange((list) => moveItem(list, from, to))

  /** Ziehen mit Maus oder Finger: die Zeile rückt nach, sobald sie die Mitte der Nachbarzeile überquert. */
  const startDrag = (e: PointerEvent, start: number) => {
    if (e.button !== 0) return
    e.preventDefault()
    let index = start
    setDragging(start)
    const onMove = (ev: globalThis.PointerEvent) => {
      const rows = body.current?.children
      if (!rows) return
      const middle = (i: number) => {
        const box = rows[i].getBoundingClientRect()
        return box.top + box.height / 2
      }
      let to = index
      while (to > 0 && ev.clientY < middle(to - 1)) to--
      while (to < rows.length - 1 && ev.clientY > middle(to + 1)) to++
      if (to !== index) {
        move(index, to)
        index = to
        setDragging(to)
      }
      // am Rand des sichtbaren Bereichs mitscrollen
      const scroller = body.current?.closest('.content')
      const view = scroller?.getBoundingClientRect()
      if (view && ev.clientY < view.top + 48) scroller!.scrollTop -= 12
      if (view && ev.clientY > view.bottom - 48) scroller!.scrollTop += 12
    }
    const stop = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
      setDragging(null)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
    stopDrag.current = stop
  }

  const moveByKey = (e: KeyboardEvent, index: number) => {
    const delta = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
    const to = index + delta
    if (!delta) return
    e.preventDefault()
    if (to < 0 || to >= items.length) return
    focusNext.current = [to, '.drag']
    move(index, to)
  }

  return (
    <>
      {items.length ? (
        <table className="rt items" onKeyDown={(e) => { if (focusNextRow(e)) setPicking(true) }}>
          <thead>
            <tr><th aria-label="Reihenfolge" /><th>Zutat</th><th className="num">Menge</th><th>Einheit</th><th className="num">Kosten</th><th /></tr>
          </thead>
          <tbody ref={body}>
            {items.map((item, k) => {
              const ing = ingredients.get(item.ingredientId)
              return (
                <tr key={keys[k]} className={dragging === k ? 'dragging' : undefined}>
                  <td className="grip">
                    <button className="drag" type="button" aria-label={`${ing?.name || 'Zutat'} verschieben`}
                      title="Ziehen oder Pfeiltasten" onPointerDown={(e) => startDrag(e, k)} onKeyDown={(e) => moveByKey(e, k)}>
                      ⠿
                    </button>
                  </td>
                  <td className="wide">
                    <select aria-label="Zutat" value={ing ? item.ingredientId : ''}
                      onChange={(e) => onChange((list) => { list[k].ingredientId = e.target.value })}>
                      {!ing && <option value="" disabled>{item.ingredientId ? '— gelöschte Zutat —' : 'Bitte wählen …'}</option>}
                      {sorted.map((i) => <option key={i.id} value={i.id}>{i.name || 'Ohne Namen'}</option>)}
                    </select>
                  </td>
                  <td className="amount">
                    <NumberInput aria-label="Menge" enterKeyHint="next" value={item.amount}
                      onValueChange={(v) => onChange((list) => { list[k].amount = v })} />
                  </td>
                  <td className="unit">{ing?.unit ?? '–'}</td>
                  <td className="num strong">{formatEuro(ingredientCost(ing, item.amount))}</td>
                  <td>
                    <button className="x" type="button" aria-label="Zutat entfernen"
                      onClick={() => onChange((list) => { list.splice(k, 1) }, `${ing?.name || 'Zutat'} entfernt`)}>✕</button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      ) : empty && <p className="empty">{empty}</p>}
      <div className="btns">
        <button type="button" className={children ? undefined : 'pri'} onClick={() => setPicking(true)}>+ Zutaten</button>
        {children}
      </div>
      {picking && (
        <IngredientPicker
          used={new Set(items.map((it) => it.ingredientId))}
          onClose={() => setPicking(false)}
          onAdd={(ids) => {
            setPicking(false)
            focusNext.current = [items.length, '.amount input']
            onChange((list) => addItems(list, ids))
          }}
        />
      )}
    </>
  )
}
