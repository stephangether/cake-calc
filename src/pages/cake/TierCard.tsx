import { Link } from 'react-router'
import { Field } from '../../components/Field'
import { ItemsTable } from '../../components/ItemsTable'
import { NumberInput } from '../../components/NumberInput'
import { RecipeSelect } from '../../components/RecipeSelect'
import { ShapeSelect } from '../../components/ShapeSelect'
import { addPart, duplicateTier, findCake, moveTier, removePart, removeTier } from '../../domain/actions'
import { formatEuro, formatNumber } from '../../domain/format'
import { changeShape } from '../../domain/geometry'
import type { TierCalculation } from '../../domain/pricing'
import type { Recipe, Tier } from '../../domain/types'
import { useStore } from '../../state/useStore'

interface Props {
  cakeId: string
  tier: Tier
  index: number
  count: number
  calc: TierCalculation
  recipes: Recipe[]
  /** „Stock 2“ bzw. „Blech“ */
  name: string
  sheet: boolean
}

export function TierCard({ cakeId, tier, index, count, calc, recipes, name, sheet }: Props) {
  const { update } = useStore()
  const position = !sheet && count > 1 ? (index === 0 ? ' · unten' : index === count - 1 ? ' · oben' : '') : ''
  const edit = (fn: (t: Tier) => void) =>
    update((d) => {
      const t = findCake(d, cakeId)?.tiers[index]
      if (t) fn(t)
    })

  return (
    <section className="tier" aria-label={name}>
      <div className="thead">
        <h3>
          {name}
          {position}
        </h3>
        <span className="tc">{formatEuro(calc.cost)}</span>
        <span className="tools">
          {!sheet && (
            <>
              <button className="x" type="button" aria-label={`${name} nach unten`} disabled={index === 0}
                onClick={() => update((d) => moveTier(d, cakeId, index, -1))}>↓</button>
              <button className="x" type="button" aria-label={`${name} nach oben`} disabled={index === count - 1}
                onClick={() => update((d) => moveTier(d, cakeId, index, 1))}>↑</button>
            </>
          )}
          <button className="x" type="button" aria-label={`${name} duplizieren`} title="Duplizieren"
            onClick={() => update((d) => duplicateTier(d, cakeId, index))}>⧉</button>
          <button className="x" type="button" aria-label={`${name} entfernen`}
            onClick={() => update((d) => removeTier(d, cakeId, index), { undo: `${name} entfernt` })}>✕</button>
        </span>
      </div>

      <div className="row">
        <Field label="Form">
          {(id) => (
            <ShapeSelect id={id} value={tier.shape} onChange={(shape) => edit((t) => changeShape(t, shape))} />
          )}
        </Field>
        {tier.shape !== 'round' ? (
          <>
            <Field label="Länge (cm)">{(id) => <NumberInput id={id} value={tier.length} onValueChange={(v) => edit((t) => { t.length = v })} />}</Field>
            <Field label="Breite (cm)">{(id) => <NumberInput id={id} value={tier.width} onValueChange={(v) => edit((t) => { t.width = v })} />}</Field>
          </>
        ) : (
          <Field label="Durchmesser (cm)">{(id) => <NumberInput id={id} value={tier.diameter} onValueChange={(v) => edit((t) => { t.diameter = v })} />}</Field>
        )}
        <Field label="Höhe (cm)">{(id) => <NumberInput id={id} value={tier.height} onValueChange={(v) => edit((t) => { t.height = v })} />}</Field>
      </div>

      {tier.parts.length > 0 ? (
        <table className="rt parts">
          <thead>
            <tr><th>Grundrezept</th><th className="num">Menge %</th><th className="num">Faktor</th><th className="num">Kosten</th><th /></tr>
          </thead>
          <tbody>
            {tier.parts.map((part, pi) => {
              const pc = calc.parts[pi]
              return (
                <tr key={pi}>
                  <td className="wide" data-l="Grundrezept">
                    <RecipeSelect aria-label="Grundrezept" recipes={recipes} value={part.recipeId}
                      onChange={(rid) => edit((t) => { t.parts[pi].recipeId = rid })} />
                  </td>
                  <td className="amount" data-l="Menge %">
                    <NumberInput aria-label="Menge in Prozent" value={part.percent}
                      onValueChange={(v) => edit((t) => { t.parts[pi].percent = v })} />
                  </td>
                  <td className="num unit" data-l="Faktor"
                    title={pc?.scaling === 'surface' ? 'umgerechnet nach Oberfläche' : pc?.scaling ? 'umgerechnet nach Volumen' : undefined}>
                    {pc?.scaling ? `× ${formatNumber(pc.factor, 2)}` : '–'}
                  </td>
                  <td className="num strong" data-l="Kosten">{formatEuro(pc?.cost ?? 0)}</td>
                  <td>
                    <button className="x" type="button" aria-label="Rezept entfernen"
                      onClick={() => update((d) => removePart(d, cakeId, index, pi), { undo: 'Rezept entfernt' })}>✕</button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      ) : !tier.items.length && (
        <p className="empty">Noch nichts {sheet ? 'auf diesem Blech' : 'in diesem Stock'}.</p>
      )}

      <ItemsTable items={tier.items}
        onChange={(fn, undo) => update((d) => {
          const t = findCake(d, cakeId)?.tiers[index]
          if (t) fn(t.items)
        }, { undo })}>
        {recipes.length ? (
          <button type="button" onClick={() => update((d) => addPart(d, cakeId, index))}>+ Grundrezept</button>
        ) : (
          <span className="empty">Noch keine Grundrezepte vorhanden. <Link to="/rezepte">Jetzt anlegen</Link></span>
        )}
      </ItemsTable>
    </section>
  )
}
