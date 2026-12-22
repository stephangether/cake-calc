import { useState } from 'react'
import { Link } from 'react-router'
import { Field } from '../../components/Field'
import { Help } from '../../components/Help'
import { OvenIcon, PrinterIcon } from '../../components/Icons'
import { NumberInput } from '../../components/NumberInput'
import { formatAmount, formatNumber } from '../../domain/format'
import { describeShape, recipeShape, tierNames } from '../../domain/geometry'
import { bakingPlan, instructionSteps, type PlanStep } from '../../domain/plan'
import type { Cake } from '../../domain/types'
import { useStore } from '../../state/useStore'
import { useProgress } from './useProgress'
import { useWakeLock } from './useWakeLock'

export function BakingPlanView({ cake }: { cake: Cake }) {
  const { state, update } = useStore()
  const steps = bakingPlan(cake, state)
  const { done, toggle, reset } = useProgress(cake.id)
  const [awake, setAwake] = useState(true)
  useWakeLock(awake)

  return (
    <main className="page">
      <div className="col wide">
        <section className="card plan-intro">
          <h2>Backplan</h2>
          <Help summary="Wie entsteht der Plan?">
            Böden werden für jeden Stock bzw. jedes Blech einzeln gerührt und gebacken. Füllungen, Cremes und Überzüge
            werden zusammen zubereitet. Passt die Menge nicht in die Rührschüssel, wird auf mehrere Rührgänge aufgeteilt.
            Erledigte Zutaten und Schritte kannst du abhaken.
          </Help>
          <div className="row">
            <Field label="Rührschüssel: max. Teig pro Rührgang (g)">
              {(id) => (
                <NumberInput id={id} value={state.settings.maxBatchMass}
                  onValueChange={(v) => update((d) => { d.settings.maxBatchMass = v })} />
              )}
            </Field>
            <div className="print-cell">
              <button type="button" onClick={() => window.print()}>
                <PrinterIcon /> Drucken
              </button>
            </div>
          </div>
          <p className="hint tight">Gilt für alle Torten. Einzelne Grundrezepte können einen eigenen Wert haben (z. B. aufgeschlagener Biskuit).</p>
          <div className="btns">
            {'wakeLock' in navigator && (
              <label className="check">
                <input type="checkbox" checked={awake} onChange={(e) => setAwake(e.target.checked)} />
                Bildschirm eingeschaltet lassen
              </label>
            )}
            {done.size > 0 && <button type="button" onClick={reset}>Häkchen zurücksetzen</button>}
          </div>
        </section>

        {steps.map((step, i) => <PlanCard key={step.key} cake={cake} step={step} number={i + 1} done={done} onToggle={toggle} />)}
        {!steps.length && <p className="empty">Noch keine Grundrezepte in den Stockwerken – füge in der Kalkulation welche hinzu.</p>}
      </div>
    </main>
  )
}

interface CardProps {
  cake: Cake
  step: PlanStep
  number: number
  done: Set<string>
  onToggle: (key: string) => void
}

function PlanCard({ cake, step, number, done, onToggle }: CardProps) {
  const { recipe, tier, batches } = step
  const instructions = instructionSteps(recipe.instructions)
  const sizeDiffers = Math.abs(step.factor - 1) > 0.05

  return (
    <article className="plan-step" aria-label={`Schritt ${number}: ${recipe.name}`}>
      <header>
        <span className="step-no" aria-hidden="true">{number}</span>
        <div>
          {!step.extra && <span className="pill">{recipe.category}</span>}
          <h3>{recipe.name || 'Ohne Namen'}</h3>
          <p className="meta">
            {step.extra ? tierNames(cake, step.tierIndexes) : tier
              ? <>{tierNames(cake, step.tierIndexes)} · Form {describeShape(tier)}</>
              : <>für {tierNames(cake, step.tierIndexes)} · zusammen zubereiten</>}
          </p>
        </div>
      </header>

      {!step.extra && (
        <ul className="facts">
          <li>Menge <b>× {formatNumber(step.factor, 2)}</b></li>
          {step.mass > 0 && <li>≈ <b>{formatNumber(step.mass)} g</b> Teig/Masse</li>}
          <li className={batches > 1 ? 'warn' : undefined}>
            <b>{batches} {batches === 1 ? 'Rührgang' : 'Rührgänge'}</b>
            {batches > 1 && <> à ≈ {formatNumber(step.mass / batches)} g</>}
          </li>
          {recipe.ovenTemperature > 0 && (
            <li><OvenIcon /> <b>{formatNumber(recipe.ovenTemperature)} °C</b>{recipe.bakeMinutes > 0 && <> · ca. {formatNumber(recipe.bakeMinutes)} min</>}</li>
          )}
        </ul>
      )}

      {recipe.ovenTemperature > 0 && sizeDiffers && tier && (
        <p className="hint">
          Die Backzeit gilt für die Grundgröße {describeShape(recipeShape(recipe))} –
          bei dieser Form länger bzw. kürzer, Stäbchenprobe machen.
        </p>
      )}

      <table className="plan-ingredients">
        <thead>
          <tr><th>{batches > 1 ? `Zutaten je Rührgang (${batches}×)` : 'Zutaten'}</th><th className="num">Menge</th></tr>
        </thead>
        <tbody>
          {step.lines.map((l) => {
            // Menge im Schlüssel: ändert sie sich, ist die Zutat wieder offen
            const key = `${step.key}|z|${l.ingredient.id}|${Math.round(l.amount * 10)}`
            return (
              <tr key={l.ingredient.id} className={done.has(key) ? 'done' : undefined}>
                <td>
                  <label className="tick">
                    <input type="checkbox" checked={done.has(key)} onChange={() => onToggle(key)} />
                    <span>{l.ingredient.name}</span>
                  </label>
                </td>
                <td className="num">{formatAmount(l.amount, l.ingredient.unit)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>

      {step.missingWeights.length > 0 && (
        <p className="hint warn-text">
          Stückgewicht fehlt bei {step.missingWeights.map((i) => i.name).join(', ')} – die Teigmenge ist dadurch zu
          niedrig. <Link to="/zutaten">In den Zutaten ergänzen</Link>
        </p>
      )}

      {instructions.length ? (
        <ol className="steps">
          {instructions.map((text, i) => {
            const key = `${step.key}|s|${i}|${text}`
            return (
              <li key={i} className={done.has(key) ? 'done' : undefined}>
                <label className="tick">
                  <input type="checkbox" checked={done.has(key)} onChange={() => onToggle(key)} />
                  <span>{text}</span>
                </label>
              </li>
            )
          })}
        </ol>
      ) : !step.extra && (
        <p className="hint">Noch keine Anleitung. <Link to={`/rezepte/${recipe.id}`}>Im Grundrezept ergänzen</Link></p>
      )}
      {recipe.note && <p className="note-box">{recipe.note}</p>}
    </article>
  )
}
