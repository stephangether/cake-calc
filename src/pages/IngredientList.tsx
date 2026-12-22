import { useState } from 'react'
import { Dialog } from '../components/Dialog'
import { IngredientForm } from '../components/IngredientForm'
import { deleteIngredient, describeUsage, saveIngredient } from '../domain/actions'
import { newIngredient } from '../domain/factories'
import { unitPrice } from '../domain/pricing'
import type { Ingredient } from '../domain/types'
import { useStore } from '../state/useStore'

/** Schmale Bildschirme: eine Zeile je Zutat, bearbeitet wird im Dialog. */
export function IngredientList({ filter }: { filter: string }) {
  const { state, update } = useStore()
  const [draft, setDraft] = useState<Ingredient | null>(null)

  const q = filter.trim().toLowerCase()
  const visible = state.ingredients.filter((i) => i.name.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name, 'de'))
  const existing = draft && state.ingredients.some((i) => i.id === draft.id)
  const close = () => setDraft(null)

  const remove = (ing: Ingredient) => {
    const used = describeUsage(state, ing.id)
    const usage = used ? ` und entfernt aus: ${used}` : ''
    update((d) => deleteIngredient(d, ing.id), { undo: `„${ing.name || 'Zutat'}“ gelöscht${usage}` })
    close()
  }

  return (
    <>
      <ul className="ing-list">
        {visible.map((i) => (
          <li key={i.id}>
            <button type="button" onClick={() => setDraft(i)}>
              <span>{i.name || 'Ohne Namen'}</span>
              <span>{unitPrice(i)}</span>
            </button>
          </li>
        ))}
      </ul>
      {!visible.length && <p className="empty">{q ? 'Keine Zutat gefunden.' : 'Noch keine Zutaten.'}</p>}
      <div className="btns">
        <button className="pri" type="button" onClick={() => setDraft(newIngredient())}>+ Zutat</button>
      </div>
      {draft && (
        <Dialog label={existing ? 'Zutat bearbeiten' : 'Neue Zutat'} onClose={close}>
          <IngredientForm title={existing ? 'Zutat bearbeiten' : 'Neue Zutat'} draft={draft}
            onChange={(patch) => setDraft((d) => d && { ...d, ...patch })}
            onSave={() => { update((d) => saveIngredient(d, draft)); close() }}>
            {existing && <button className="danger start" type="button" onClick={() => remove(draft)}>Löschen</button>}
            <button type="button" onClick={close}>Abbrechen</button>
            <button className="pri" type="submit">Speichern</button>
          </IngredientForm>
        </Dialog>
      )}
    </>
  )
}
