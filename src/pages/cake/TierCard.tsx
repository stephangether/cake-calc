import { Link } from 'react-router'
import { Field } from '../../components/Field'
import { NumberInput } from '../../components/NumberInput'
import { RecipeSelect } from '../../components/RecipeSelect'
import { addPart, duplicateTier, findCake, moveTier, removePart, removeTier } from '../../domain/actions'
import { formatEuro, formatNumber } from '../../domain/format'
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
}

export function TierCard({ cakeId, tier, index, count, calc, recipes }: Props) {
  const { update } = useStore()
  const n = index + 1
  const position = count > 1 ? (index === 0 ? ' · unten' : index === count - 1 ? ' · oben' : '') : ''
  const edit = (fn: (t: Tier) => void) =>
    update((d) => {
      const t = findCake(d, cakeId)?.tiers[index]
      if (t) fn(t)
    })

  return (
    <section className="tier" aria-label={`Stock ${n}`}>
      <div className="thead">
        <h3>
          Stock {n}
          {position}
        </h3>
        <span className="tc">{formatEuro(calc.cost)}</span>
        <span className="tools">
          <button className="x" type="button" aria-label={`Stock ${n} nach unten`} disabled={index === 0}
            onClick={() => update((d) => moveTier(d, cakeId, index, -1))}>↓</button>
          <button className="x" type="button" aria-label={`Stock ${n} nach oben`} disabled={index === count - 1}
            onClick={() => update((d) => moveTier(d, cakeId, index, 1))}>↑</button>
          <button className="x" type="button" aria-label={`Stock ${n} duplizieren`} title="Duplizieren"
            onClick={() => update((d) => duplicateTier(d, cakeId, index))}>⧉</button>
          <button className="x" type="button" aria-label={`Stock ${n} entfernen`}
            onClick={() => {
              if (tier.parts.length && !window.confirm(`Stock ${n} entfernen?`)) return
              update((d) => removeTier(d, cakeId, index))
            }}>✕</button>
        </span>
      </div>

      <div className="row">
        <Field label="Form">
          {(id) => (
            <select id={id} value={tier.shape} onChange={(e) => edit((t) => {
              const shape = e.target.value as Tier['shape']
              if (shape === 'rect' && t.shape === 'round') { t.length ||= t.diameter; t.width ||= t.diameter }
              t.shape = shape
            })}>
              <option value="round">rund</option>
              <option value="rect">eckig</option>
            </select>
          )}
        </Field>
        {tier.shape === 'rect' ? (
          <>
            <Field label="Länge (cm)">{(id) => <NumberInput id={id} value={tier.length} onValueChange={(v) => edit((t) => { t.length = v })} />}</Field>
            <Field label="Breite (cm)">{(id) => <NumberInput id={id} value={tier.width} onValueChange={(v) => edit((t) => { t.width = v })} />}</Field>
          </>
        ) : (
          <Field label="Durchmesser (cm)">{(id) => <NumberInput id={id} value={tier.diameter} onValueChange={(v) => edit((t) => { t.diameter = v })} />}</Field>
        )}
        <Field label="Höhe (cm)">{(id) => <NumberInput id={id} value={tier.height} onValueChange={(v) => edit((t) => { t.height = v })} />}</Field>
      </div>

      {tier.parts.length ? (
        <table className="rt parts">
          <thead>
            <tr><th>Grundrezept</th><th className="num">Menge %</th><th className="num">Faktor</th><th className="num">Kosten</th><th /></tr>
          </thead>
          <tbody>
            {tier.parts.map((part, pi) => {
              const pc = calc.parts[pi]
              return (
                <tr key={pi}>
                  <td data-l="Grundrezept">
                    <RecipeSelect aria-label="Grundrezept" recipes={recipes} value={part.recipeId}
                      onChange={(rid) => edit((t) => { t.parts[pi].recipeId = rid })} />
                  </td>
                  <td data-l="Menge %">
                    <NumberInput aria-label="Menge in Prozent" value={part.percent}
                      onValueChange={(v) => edit((t) => { t.parts[pi].percent = v })} />
                  </td>
                  <td className="num" data-l="Faktor"
                    title={pc?.scaling === 'surface' ? 'umgerechnet nach Oberfläche' : pc?.scaling ? 'umgerechnet nach Volumen' : undefined}>
                    {pc?.scaling ? `× ${formatNumber(pc.factor, 2)}` : '–'}
                  </td>
                  <td className="num strong" data-l="Kosten">{formatEuro(pc?.cost ?? 0)}</td>
                  <td>
                    <button className="x" type="button" aria-label="Rezept entfernen"
                      onClick={() => update((d) => removePart(d, cakeId, index, pi))}>✕</button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      ) : (
        <p className="empty">Noch kein Grundrezept in diesem Stock.</p>
      )}

      <div className="btns">
        {recipes.length ? (
          <button type="button" onClick={() => update((d) => addPart(d, cakeId, index))}>+ Grundrezept</button>
        ) : (
          <span className="empty">Noch keine Grundrezepte vorhanden. <Link to="/rezepte">Jetzt anlegen</Link></span>
        )}
      </div>
    </section>
  )
}
