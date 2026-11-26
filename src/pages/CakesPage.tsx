import { Link, useNavigate } from 'react-router'
import { CakeSketch } from '../components/CakeSketch'
import { createCake } from '../domain/actions'
import { createId } from '../domain/factories'
import { formatEuro } from '../domain/format'
import { calculateCake } from '../domain/pricing'
import { useStore } from '../state/useStore'

/** Übersicht aller Torten als Karten – Antippen öffnet die Torte. */
export function CakesPage() {
  const { state, update } = useStore()
  const navigate = useNavigate()
  const cakes = [...state.cakes].sort((a, b) => a.name.localeCompare(b.name, 'de'))

  const create = () => {
    const id = createId()
    update((d) => { createCake(d, id) })
    navigate(`/torte/${id}`)
  }

  return (
    <main className="page">
      <div className="cake-grid">
        {cakes.map((cake) => {
          const calc = calculateCake(cake, state)
          const tiers = cake.tiers.length
          return (
            <Link key={cake.id} to={`/torte/${cake.id}`} className="cake-card">
              <div className="cake-card-sketch">
                <CakeSketch tiers={cake.tiers} tone="light" />
              </div>
              <h2>{cake.name || 'Ohne Namen'}</h2>
              <p className="meta">
                {tiers} {tiers === 1 ? 'Stock' : 'Stöcke'} · {calc.portions} Stück
              </p>
              <p className="price">
                <b>{formatEuro(calc.total)}</b>
                <span>{formatEuro(calc.perPiece)} / Stück</span>
              </p>
            </Link>
          )
        })}
        <button type="button" className="cake-card new" onClick={create}>
          <span className="plus" aria-hidden="true">+</span>
          Neue Torte
        </button>
      </div>
      {!cakes.length && <p className="hint center">Noch keine Torten – lege deine erste an.</p>}
    </main>
  )
}
