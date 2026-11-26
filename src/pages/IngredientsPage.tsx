import { useState } from 'react'
import { Field } from '../components/Field'
import { NumberInput } from '../components/NumberInput'
import { addIngredient, deleteIngredient, ingredientUsage } from '../domain/actions'
import { createId } from '../domain/factories'
import { unitPrice } from '../domain/pricing'
import { UNITS, type Ingredient, type Unit } from '../domain/types'
import { useStore } from '../state/useStore'

const sortedIds = (list: Ingredient[]) => [...list].sort((a, b) => a.name.localeCompare(b.name, 'de')).map((i) => i.id)

export function IngredientsPage() {
  const { state, update } = useStore()
  const [filter, setFilter] = useState('')
  // Reihenfolge nur beim Öffnen/Hinzufügen festlegen, damit Zeilen beim Tippen nicht springen
  const [order, setOrder] = useState(() => sortedIds(state.ingredients))

  const byId = new Map(state.ingredients.map((i) => [i.id, i]))
  const known = new Set(order)
  const rows = [
    ...order.map((id) => byId.get(id)).filter((i): i is Ingredient => !!i),
    ...state.ingredients.filter((i) => !known.has(i.id)),
  ]
  const q = filter.trim().toLowerCase()
  const visible = q ? rows.filter((i) => i.name.toLowerCase().includes(q)) : rows

  const edit = (id: string, fn: (i: Ingredient) => void) =>
    update((d) => {
      const i = d.ingredients.find((x) => x.id === id)
      if (i) fn(i)
    })

  return (
    <main className="page">
      <div className="col wide">
        <h2>Zutaten &amp; Einkaufspreise</h2>
        <p className="hint">
          Packungspreis und -größe aus deinem Einkauf. Ändert sich ein Preis, rechnen alle Grundrezepte und Torten
          automatisch neu. Beispielpreise sind Richtwerte – bitte durch deine eigenen ersetzen. Bei Stückware (z. B. Eier)
          hilft das Gewicht je Stück, die Teigmenge im Backplan zu berechnen.
        </p>
        <div className="row spaced-b">
          <Field label="Suchen">
            {(id) => <input id={id} type="search" placeholder="z. B. Butter" value={filter} onChange={(e) => setFilter(e.target.value)} />}
          </Field>
        </div>
        <table className="rt ingt">
          <thead>
            <tr>
              <th>Zutat</th><th className="num">Packung €</th><th className="num">Packung Menge</th><th>Einheit</th>
              <th className="num">g je Stk</th><th className="num">Preis je kg / l / Stk</th><th>Verwendet</th><th />
            </tr>
          </thead>
          <tbody>
            {visible.map((ing) => {
              const used = ingredientUsage(state, ing.id)
              return (
                <tr key={ing.id}>
                  <td data-l="Zutat" className="wide">
                    <input aria-label="Zutat" type="text" value={ing.name} autoFocus={!ing.name && ing.id === order[0]}
                      onChange={(e) => edit(ing.id, (i) => { i.name = e.target.value })} />
                  </td>
                  <td data-l="Packung €">
                    <NumberInput aria-label={`Packungspreis ${ing.name}`} value={ing.packPrice}
                      onValueChange={(v) => edit(ing.id, (i) => { i.packPrice = v })} />
                  </td>
                  <td data-l="Packung Menge">
                    <NumberInput aria-label={`Packungsmenge ${ing.name}`} value={ing.packAmount}
                      onValueChange={(v) => edit(ing.id, (i) => { i.packAmount = v })} />
                  </td>
                  <td data-l="Einheit">
                    <select aria-label="Einheit" value={ing.unit} onChange={(e) => edit(ing.id, (i) => { i.unit = e.target.value as Unit })}>
                      {UNITS.map((u) => <option key={u}>{u}</option>)}
                    </select>
                  </td>
                  <td data-l="g je Stk">
                    {ing.unit === 'Stk' ? (
                      <NumberInput aria-label={`Gewicht je Stück ${ing.name}`} value={ing.pieceWeight}
                        onValueChange={(v) => edit(ing.id, (i) => { i.pieceWeight = v })} />
                    ) : <span className="empty">–</span>}
                  </td>
                  <td className="num" data-l="Preis je Einheit">{unitPrice(ing)}</td>
                  <td data-l="Verwendet">
                    {used.length ? <span className="pill">{used.length} Rezept{used.length > 1 ? 'e' : ''}</span> : <span className="empty">–</span>}
                  </td>
                  <td>
                    <button className="x" type="button" aria-label={`${ing.name || 'Zutat'} löschen`} onClick={() => {
                      const usage = used.length
                        ? `\n\nSie wird in ${used.length} Grundrezept(en) verwendet und dort entfernt: ${used.map((r) => r.name).join(', ')}`
                        : ''
                      if (window.confirm(`„${ing.name || 'Zutat'}" löschen?${usage}`)) update((d) => deleteIngredient(d, ing.id))
                    }}>✕</button>
                  </td>
                </tr>
              )
            })}
            {!visible.length && (
              <tr><td colSpan={8} className="empty">{q ? 'Keine Zutat gefunden.' : 'Noch keine Zutaten.'}</td></tr>
            )}
          </tbody>
        </table>
        <div className="btns">
          <button className="pri" type="button" onClick={() => {
            const id = createId()
            setFilter('')
            setOrder((o) => [id, ...o])
            update((d) => { addIngredient(d, id) })
          }}>+ Zutat</button>
        </div>
      </div>
    </main>
  )
}
