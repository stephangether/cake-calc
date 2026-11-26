import { NavLink } from 'react-router'
import { useStore } from '../state/useStore'
import { TABS } from './tabs'

/** Feste Tabbar am unteren Rand – auf dem iPhone Symbol über Text, ab iPad-Breite nebeneinander. */
export function TabBar() {
  const { state } = useStore()
  return (
    <nav className="tabbar" aria-label="Hauptnavigation">
      {TABS.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <span className="icon">
            <Icon />
            {to === '/sichern' && state.dirty && (
              <span className="badge" role="status" aria-label="Änderungen seit der letzten Sicherung" />
            )}
          </span>
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
