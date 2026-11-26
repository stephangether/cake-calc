import { useEffect, useState } from 'react'
import { formatEuro } from '../domain/format'
import type { CakeCalculation } from '../domain/pricing'
import type { Cake } from '../domain/types'
import { CakeSketch } from './CakeSketch'

interface Props {
  cake: Cake
  calc: CakeCalculation
  onCopy: () => Promise<void>
}

export function PriceTag({ cake, calc, onCopy }: Props) {
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => setMessage(''), 3500)
    return () => clearTimeout(t)
  }, [message])

  const parts: [string, number][] = [
    ['Zutaten', calc.ingredients],
    [`Nebenkosten (inkl. Strom ${formatEuro(calc.energy)})`, calc.extras],
    ['Arbeitszeit', calc.labor],
    ['Gewinn', calc.profit + calc.rounding],
  ]
  if (calc.vat > 0) parts.push(['Umsatzsteuer', calc.vat])

  return (
    <aside className="tag" aria-label="Preisschild">
      <div className="lbl">{cake.name || 'Torte'}</div>
      <div className="lbl">Verkaufspreis</div>
      <div className="big" data-testid="total" aria-live="polite">
        {formatEuro(calc.total)}
      </div>
      <div className="sub">
        <div>
          <div className="lbl flat">pro Stück</div>
          <b data-testid="per-piece">{formatEuro(calc.perPiece)}</b>
        </div>
        <div className="right">
          <div className="lbl flat">Selbstkosten</div>
          <b data-testid="cost">{formatEuro(calc.cost)}</b>
        </div>
      </div>
      <CakeSketch tiers={cake.tiers} />
      <div className="bars">
        {parts.map(([label, value]) => {
          const pct = calc.total > 0 ? Math.max(0, (value / calc.total) * 100) : 0
          return (
            <div className="bar" key={label}>
              <div className="t">
                <span>{label}</span>
                <span>{formatEuro(value)}</span>
              </div>
              <div className="m">
                <i style={{ width: `${pct.toFixed(1)}%` }} />
              </div>
            </div>
          )
        })}
      </div>
      <button
        type="button"
        onClick={() =>
          onCopy().then(
            () => setMessage('In die Zwischenablage kopiert.'),
            () => setMessage('Kopieren wurde vom Browser blockiert.'),
          )
        }
      >
        Kalkulation kopieren
      </button>
      <div className="note" aria-live="polite">
        {message}
      </div>
    </aside>
  )
}
