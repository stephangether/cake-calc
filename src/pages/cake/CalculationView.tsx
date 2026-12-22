import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { Field } from '../../components/Field'
import { Help } from '../../components/Help'
import { NumberInput } from '../../components/NumberInput'
import { PriceTag } from '../../components/PriceTag'
import { addTier, deleteCake, duplicateCake, findCake } from '../../domain/actions'
import { createId } from '../../domain/factories'
import { formatAmount, formatEuro, formatNumber } from '../../domain/format'
import { isSheetCake, tierNames } from '../../domain/geometry'
import { calculateCake } from '../../domain/pricing'
import { cakeSummary } from '../../domain/summary'
import type { Cake, CakeNumberField } from '../../domain/types'
import { useStore } from '../../state/useStore'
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

export function CalculationView({ cake }: { cake: Cake }) {
  const { state, update } = useStore()
  const navigate = useNavigate()
  const calc = useMemo(() => calculateCake(cake, state), [cake, state])
  const sheet = isSheetCake(cake)

  const duplicate = () => {
    const id = createId()
    update((d) => { duplicateCake(d, cake.id, id) })
    navigate(`/torte/${id}`)
  }
  const remove = () => {
    navigate('/torte', { replace: true })
    update((d) => deleteCake(d, cake.id), { undo: `„${cake.name || 'Ohne Namen'}“ gelöscht` })
  }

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
          <h2>{sheet ? 'Blechkuchen' : 'Torte'}</h2>
          <div className="row">
            <Field label={sheet ? 'Name' : 'Name der Torte'}>
              {(id) => <input id={id} type="text" value={cake.name} onChange={(e) => edit((c) => { c.name = e.target.value })} />}
            </Field>
            {numberField(['portions', 'Stücke / Portionen'])}
          </div>
          <p className="hint tight">
            Richtwert nach {sheet ? 'Fläche' : 'Volumen'}: ca. {calc.suggestedPortions} Stück.{' '}
            {cake.portions !== calc.suggestedPortions && (
              <button className="link" type="button" onClick={() => edit((c) => { c.portions = calc.suggestedPortions })}>
                übernehmen
              </button>
            )}
          </p>
        </section>

        <section className="card">
          <h2>{sheet ? 'Bleche' : 'Stockwerke'}</h2>
          <Help summary="Wie wird umgerechnet?">
            Jedes Grundrezept wird von seiner Grundgröße auf {sheet ? 'das Blech' : 'den Stock'} umgerechnet – Böden und
            Cremes nach Volumen, Überzüge nach Oberfläche. Mit „Menge %" passt du an, z. B. 50 % für eine halbe Creme-Schicht.
          </Help>
          {cake.tiers.map((tier, i) => (
            <TierCard key={tier.id} cakeId={cake.id} tier={tier} index={i} count={cake.tiers.length}
              calc={calc.tiers[i]} recipes={state.recipes} name={tierNames(cake, [i])} sheet={sheet} />
          ))}
          {!cake.tiers.length && <p className="empty">{'Noch nichts angelegt – füge ein Stockwerk hinzu.'}</p>}
          <button className="pri" type="button" onClick={() => update((d) => addTier(d, cake.id))}>{sheet ? '+ Blech' : '+ Stockwerk'}</button>
        </section>

        <section className="card">
          <h2>Zutatenbedarf</h2>
          <p className="hint">Alles zusammen – gleichzeitig deine Einkaufsliste.</p>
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
                <tr><td colSpan={4} className="empty">Noch keine Zutaten – füge oben Grundrezepte hinzu.</td></tr>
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

        <section className="card">
          <h2>{sheet ? 'Blechkuchen' : 'Torte'} verwalten</h2>
          <div className="btns">
            <button type="button" onClick={duplicate}>Duplizieren</button>
            <button className="danger" type="button" onClick={remove}>{sheet ? 'Blechkuchen' : 'Torte'} löschen</button>
          </div>
        </section>
      </div>

      <PriceTag cake={cake} calc={calc} onCopy={() => navigator.clipboard.writeText(cakeSummary(cake, state, calc))} />
    </main>
  )
}
