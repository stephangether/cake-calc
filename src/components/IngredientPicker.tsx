import { useEffect, useRef, useState } from 'react'
import { saveIngredient } from '../domain/actions'
import { newIngredient } from '../domain/factories'
import type { Ingredient } from '../domain/types'
import { useStore } from '../state/useStore'
import { Dialog } from './Dialog'
import { IngredientForm } from './IngredientForm'

interface Props {
  /** bereits vorhandene Zutaten */
  used: Set<string>
  onAdd: (ingredientIds: string[]) => void
  onClose: () => void
}

/** Dialog: mehrere Zutaten suchen und ankreuzen, fehlende direkt anlegen. */
export function IngredientPicker({ used, onAdd, onClose }: Props) {
  const { state, update } = useStore()
  const search = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [draft, setDraft] = useState<Ingredient | null>(null)

  const creating = draft !== null
  useEffect(() => {
    // nach dem Öffnen des Dialogs (dessen Effekt läuft zuerst)
    if (!creating) search.current?.focus()
  }, [creating])

  const q = query.trim().toLowerCase()
  const visible = state.ingredients
    .filter((i) => i.name.toLowerCase().includes(q))
    // Treffer am Wortanfang zuerst: „ei“ soll Eier vor „Frischkäse“ finden
    .sort((a, b) => Number(b.name.toLowerCase().startsWith(q)) - Number(a.name.toLowerCase().startsWith(q)) || a.name.localeCompare(b.name, 'de'))
  const exists = state.ingredients.some((i) => i.name.trim().toLowerCase() === q)

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const startCreate = () => setDraft(newIngredient({ name: query.trim() }))
  const change = (patch: Partial<Ingredient>) => setDraft((d) => d && { ...d, ...patch })

  const save = () => {
    update((d) => saveIngredient(d, draft!))
    setSelected((s) => [...s, draft!.id])
    setQuery('')
    setDraft(null)
  }

  return (
    <Dialog label={draft ? 'Neue Zutat' : 'Zutaten hinzufügen'} onClose={onClose}
      onCancel={draft ? () => setDraft(null) : onClose}>
        {draft ? (
          <IngredientForm title="Neue Zutat" draft={draft} onChange={change} onSave={save}>
            <button type="button" onClick={() => setDraft(null)}>Zurück</button>
            <button className="pri" type="submit">Anlegen</button>
          </IngredientForm>
        ) : (
          <>
            <h2>Zutaten hinzufügen</h2>
            <input ref={search} type="search" aria-label="Zutat suchen" placeholder="Suchen oder neu anlegen …" enterKeyHint="done"
              value={query} onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return
                e.preventDefault()
                if (!q) {
                  if (selected.length) onAdd(selected)
                } else if (visible.length) {
                  toggle(visible[0].id)
                  setQuery('')
                } else startCreate()
              }} />
            <ul className="picker-list">
              {visible.map((i) => (
                <li key={i.id}>
                  <label>
                    <input type="checkbox" checked={selected.includes(i.id)} onChange={() => toggle(i.id)} />
                    <span>{i.name || 'Ohne Namen'}</span>
                    {used.has(i.id) && <span className="pill">schon dabei</span>}
                  </label>
                </li>
              ))}
            </ul>
            {!exists && (
              <button type="button" onClick={startCreate}>
                {q ? `„${query.trim()}“ neu anlegen` : '+ Neue Zutat anlegen'}
              </button>
            )}
            <div className="btns">
              <button type="button" onClick={onClose}>Abbrechen</button>
              <button className="pri" type="button" disabled={!selected.length} onClick={() => onAdd(selected)}>
                {selected.length ? `${selected.length} hinzufügen` : 'Hinzufügen'}
              </button>
            </div>
          </>
        )}
    </Dialog>
  )
}
