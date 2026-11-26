import { Link } from 'react-router'
import { Field } from '../../components/Field'
import { OvenIcon, PrinterIcon } from '../../components/Icons'
import { NumberInput } from '../../components/NumberInput'
import { formatAmount, formatNumber } from '../../domain/format'
import { describeShape } from '../../domain/geometry'
import { bakingPlan, describeTiers, instructionSteps, type PlanStep } from '../../domain/plan'
import type { Cake } from '../../domain/types'
import { useStore } from '../../state/useStore'

export function BakingPlanView({ cake }: { cake: Cake }) {
  const { state, update } = useStore()
  const steps = bakingPlan(cake, state)

  return (
    <main className="page">
      <div className="col wide">
        <section className="card plan-intro">
          <h2>Backplan</h2>
          <p className="hint">
            Böden werden für jeden Stock einzeln gerührt und gebacken. Füllungen, Cremes und Überzüge werden für die
            ganze Torte zusammen zubereitet. Passt die Menge nicht in die Rührschüssel, wird auf mehrere Rührgänge
            aufgeteilt.
          </p>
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
        </section>

        {steps.map((step, i) => <PlanCard key={step.key} step={step} number={i + 1} />)}
        {!steps.length && <p className="empty">Noch keine Grundrezepte in den Stockwerken – füge in der Kalkulation welche hinzu.</p>}
      </div>
    </main>
  )
}

function PlanCard({ step, number }: { step: PlanStep; number: number }) {
  const { recipe, tier, batches } = step
  const instructions = instructionSteps(recipe.instructions)
  const sizeDiffers = Math.abs(step.factor - 1) > 0.05

  return (
    <article className="plan-step" aria-label={`Schritt ${number}: ${recipe.name}`}>
      <header>
        <span className="step-no" aria-hidden="true">{number}</span>
        <div>
          <span className="pill">{recipe.category}</span>
          <h3>{recipe.name || 'Ohne Namen'}</h3>
          <p className="meta">
            {tier
              ? <>{describeTiers(step.tierIndexes)} · Form {describeShape(tier)}</>
              : <>für {describeTiers(step.tierIndexes)} · zusammen zubereiten</>}
          </p>
        </div>
      </header>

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

      {recipe.ovenTemperature > 0 && sizeDiffers && tier && (
        <p className="hint">
          Die Backzeit gilt für die Grundgröße Ø {formatNumber(recipe.diameter, 1)} cm × {formatNumber(recipe.height, 1)} cm –
          bei dieser Form länger bzw. kürzer, Stäbchenprobe machen.
        </p>
      )}

      <table className="plan-ingredients">
        <thead>
          <tr><th>{batches > 1 ? `Zutaten je Rührgang (${batches}×)` : 'Zutaten'}</th><th className="num">Menge</th></tr>
        </thead>
        <tbody>
          {step.lines.map((l) => (
            <tr key={l.ingredient.id}>
              <td>{l.ingredient.name}</td>
              <td className="num">{formatAmount(l.amount, l.ingredient.unit)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {step.missingWeights.length > 0 && (
        <p className="hint warn-text">
          Stückgewicht fehlt bei {step.missingWeights.map((i) => i.name).join(', ')} – die Teigmenge ist dadurch zu
          niedrig. <Link to="/zutaten">In den Zutaten ergänzen</Link>
        </p>
      )}

      {instructions.length ? (
        <ol className="steps">{instructions.map((s, i) => <li key={i}>{s}</li>)}</ol>
      ) : (
        <p className="hint">Noch keine Anleitung. <Link to={`/rezepte/${recipe.id}`}>Im Grundrezept ergänzen</Link></p>
      )}
      {recipe.note && <p className="note-box">{recipe.note}</p>}
    </article>
  )
}
