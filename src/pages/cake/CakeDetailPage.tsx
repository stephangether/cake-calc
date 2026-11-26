import { Navigate, NavLink, Route, Routes, useParams } from 'react-router'
import { findCake } from '../../domain/actions'
import { useStore } from '../../state/useStore'
import { BakingPlanView } from './BakingPlanView'
import { CalculationView } from './CalculationView'

/** Eine Torte – mit Umschalter zwischen Kalkulation und Backplan. */
export function CakeDetailPage() {
  const { cakeId } = useParams()
  const { state } = useStore()
  const cake = findCake(state, cakeId)
  if (!cake) return <Navigate to="/torte" replace />

  const base = `/torte/${cake.id}`
  return (
    <>
      <div className="subnav">
        <nav className="segmented" aria-label="Ansicht">
          <NavLink to={base} end>Kalkulation</NavLink>
          <NavLink to={`${base}/backplan`}>Backplan</NavLink>
        </nav>
      </div>
      <Routes>
        <Route index element={<CalculationView cake={cake} />} />
        <Route path="backplan" element={<BakingPlanView cake={cake} />} />
        <Route path="*" element={<Navigate to={base} replace />} />
      </Routes>
    </>
  )
}
