import type { FormEvent, ReactNode } from 'react'
import { unitPrice } from '../domain/pricing'
import { UNITS, type Ingredient, type Unit } from '../domain/types'
import { Field } from './Field'
import { NumberInput } from './NumberInput'

interface Props {
  title: string
  draft: Ingredient
  onChange: (patch: Partial<Ingredient>) => void
  onSave: () => void
  /** Schaltflächen */
  children: ReactNode
}

/** Alle Angaben zu einer Zutat – zum Anlegen und Bearbeiten im Dialog. */
export function IngredientForm({ title, draft, onChange, onSave, children }: Props) {
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (draft.name.trim()) onSave()
  }
  return (
    <form onSubmit={submit} onFocus={(e) => { if (e.target instanceof HTMLInputElement) e.target.select() }}>
      <h2>{title}</h2>
      <Field label="Name">
        {(id) => <input id={id} type="text" autoFocus={!draft.name} required value={draft.name} onChange={(e) => onChange({ name: e.target.value })} />}
      </Field>
      <div className="row">
        <Field label="Packung €">
          {(id) => <NumberInput id={id} value={draft.packPrice} onValueChange={(v) => onChange({ packPrice: v })} />}
        </Field>
        <Field label="Packung Menge">
          {(id) => <NumberInput id={id} value={draft.packAmount} onValueChange={(v) => onChange({ packAmount: v })} />}
        </Field>
        <Field label="Einheit">
          {(id) => (
            <select id={id} value={draft.unit} onChange={(e) => onChange({ unit: e.target.value as Unit })}>
              {UNITS.map((u) => <option key={u}>{u}</option>)}
            </select>
          )}
        </Field>
        {draft.unit === 'Stk' && (
          <Field label="g je Stk">
            {(id) => <NumberInput id={id} value={draft.pieceWeight} onValueChange={(v) => onChange({ pieceWeight: v })} />}
          </Field>
        )}
      </div>
      <p className="hint flat">Preis: {unitPrice(draft)}</p>
      <div className="btns">{children}</div>
    </form>
  )
}
