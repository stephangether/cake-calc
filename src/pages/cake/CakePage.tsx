import { useMemo } from 'react'
import { Field } from '../../components/Field'
import { NumberInput } from '../../components/NumberInput'
import { PriceTag } from '../../components/PriceTag'
import { addTier, createCake, deleteCake, duplicateCake, findCake } from '../../domain/actions'
import { formatAmount, formatEuro, formatNumber } from '../../domain/format'
import { calculateCake } from '../../domain/pricing'
import { cakeSummary } from '../../domain/summary'
import type { Cake, CakeNumberField } from '../../domain/types'
import { useCurrentCake, useStore } from '../../state/useStore'
import { TierCard } from './TierCard'

const COST_FIELDS: [CakeNumberField, string][] = [
  ['ovenMinutes', 'Backzeit gesamt (Minuten)'],
  ['ovenKw', 'Ofenleistung (kW)'],
  ['kwhPrice', 'Strompreis (€/kWh)'],
  ['packaging', 'Verpackung, Karton, Platte (€)'],
  ['decoration', 'Deko, Topper, Figuren (€)'],
  ['misc', 'Sonstiges, Stützen, Abnutzung (€)'],
]
const PROFIT_FIELDS: [CakeNumberField, string][] = [
  ['laborHours', 'Arbeitszeit (Stunden)'],
  ['hourlyRate', 'Stundensatz (€)'],
  ['marginPercent', 'Aufschlag auf Kosten (%)'],
  ['vatPercent', 'USt. (%)'],
]

export function CakePage() {
  const { state, update } = useStore()
  const cake = useCurrentCake()
  const calc = useMemo(() => calculateCake(cake, state), [cake, state])
  const sortedCakes = useMemo(() => [...state.cakes].sort((a, b) => a.name.localeCompare(b.name, 'de')), [state.cakes])

  const edit = (fn: (c: Cake) => void) =>
    update((d) => {
      const c = findCake(d, cake.id)
      if (c) fn(c)
    })
  const numberField = ([field, label]: [CakeNumberField, string]) => (
    <Field key={field} label={label}>
      {(id) => <NumberInput id={id} value={cake[field]} onValueChange={(v) => edit((c) => { c[field] = v })} />}
    </Field>
  )

  return (
    <main className="grid">
      <div>
        <section className="card">
          <h2>Torte</h2>
          <Field label="Gespeicherte Torten">
            {(id) => (
              <select id={id} value={cake.id}
                onChange={(e) => update((d) => { d.currentCakeId = e.target.value }, { markDirty: false })}>
                {sortedCakes.map((c) => <option key={c.id} value={c.id}>{c.name || 'Ohne Namen'}</option>)}
              </select>
            )}
          </Field>
          <div className="btns">
            <button className="pri" type="button" onClick={() => update(createCake)}>+ Neue Torte</button>
            <button type="button" onClick={() => update((d) => duplicateCake(d, cake.id))}>Duplizieren</button>
            <button className="danger" type="button"
              onClick={() => window.confirm(`„${cake.name || 'Ohne Namen'}" wirklich löschen?`) && update((d) => deleteCake(d, cake.id))}>
              Löschen
            </button>
          </div>
          <div className="row spaced">
            <Field label="Name der Torte">
              {(id) => <input id={id} type="text" value={cake.name} onChange={(e) => edit((c) => { c.name = e.target.value })} />}
            </Field>
            {numberField(['portions', 'Stücke / Portionen'])}
          </div>
          <p className="hint tight">
            Richtwert nach Volumen: ca. {calc.suggestedPortions} Stück.{' '}
            {cake.portions !== calc.suggestedPortions && (
              <button className="link" type="button" onClick={() => edit((c) => { c.portions = calc.suggestedPortions })}>
                übernehmen
              </button>
            )}
          </p>
        </section>

        <section className="card">
          <h2>Stockwerke</h2>
          <p className="hint">
            Jedes Grundrezept wird von seiner Grundgröße auf den Stock umgerechnet – Böden und Cremes nach Volumen,
            Überzüge nach Oberfläche. Mit „Menge %" passt du an, z. B. 50 % für eine halbe Creme-Schicht.
          </p>
          {cake.tiers.map((tier, i) => (
            <TierCard key={tier.id} cakeId={cake.id} tier={tier} index={i} count={cake.tiers.length}
              calc={calc.tiers[i]} recipes={state.recipes} />
          ))}
          {!cake.tiers.length && <p className="empty">Noch kein Stockwerk – füge eines hinzu.</p>}
          <button className="pri" type="button" onClick={() => update((d) => addTier(d, cake.id))}>+ Stockwerk</button>
        </section>

        <section className="card">
          <h2>Zutatenbedarf</h2>
          <p className="hint">Alle Stockwerke zusammen – gleichzeitig deine Einkaufsliste.</p>
          <table className="need">
            <thead>
              <tr><th>Zutat</th><th className="num">Menge</th><th className="num">Einkauf</th><th className="num">Kosten</th></tr>
            </thead>
            <tbody>
              {calc.needs.map(({ ingredient: ing, amount, packs, cost }) => (
                <tr key={ing.id}>
                  <td>{ing.name || 'Zutat'}</td>
                  <td className="num">{formatAmount(amount, ing.unit)}</td>
                  <td className="num">{packs ? `${packs} × ${formatNumber(ing.packAmount, 1)} ${ing.unit}` : '–'}</td>
                  <td className="num">{formatEuro(cost)}</td>
                </tr>
              ))}
              {!calc.needs.length && (
                <tr><td colSpan={4} className="empty">Noch keine Zutaten – füge den Stockwerken Grundrezepte hinzu.</td></tr>
              )}
            </tbody>
            {calc.needs.length > 0 && (
              <tfoot>
                <tr><td>Zutaten gesamt</td><td /><td /><td className="num">{formatEuro(calc.ingredients)}</td></tr>
              </tfoot>
            )}
          </table>
        </section>

        <section className="card">
          <h2>Nebenkosten</h2>
          <div className="row">{COST_FIELDS.map(numberField)}</div>
        </section>

        <section className="card">
          <h2>Arbeitszeit &amp; Gewinn</h2>
          <div className="row">{PROFIT_FIELDS.map(numberField)}</div>
          <label className="check">
            <input type="checkbox" checked={cake.roundToHalf} onChange={(e) => edit((c) => { c.roundToHalf = e.target.checked })} />
            Endpreis auf volle 50 Cent aufrunden
          </label>
          <p className="hint">Als Hobbybäcker meist 0 % USt. – trag nur etwas ein, wenn du umsatzsteuerpflichtig bist.</p>
        </section>
      </div>

      <PriceTag cake={cake} calc={calc} onCopy={() => navigator.clipboard.writeText(cakeSummary(cake, state, calc))} />
    </main>
  )
}
