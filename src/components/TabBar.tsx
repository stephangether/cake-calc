import { NavLink } from 'react-router'
import { useStore } from '../state/useStore'
import { BasketIcon, BookIcon, CakeIcon, SaveIcon } from './Icons'

const TABS = [
  { to: '/torte', label: 'Torte', Icon: CakeIcon },
  { to: '/rezepte', label: 'Grundrezepte', Icon: BookIcon },
  { to: '/zutaten', label: 'Zutaten', Icon: BasketIcon },
  { to: '/sichern', label: 'Sichern', Icon: SaveIcon },
] as const

/** Oben im Kopfbereich (Desktop) bzw. fest am unteren Rand (Handy). */
export function TabBar() {
  const { state } = useStore()
  return (
    <nav className="tabbar" aria-label="Hauptnavigation">
      {TABS.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <Icon />
          <span>{label}</span>
          {to === '/sichern' && state.dirty && (
            <span className="badge" role="status" aria-label="Änderungen seit der letzten Sicherung" />
          )}
        </NavLink>
      ))}
    </nav>
  )
}
