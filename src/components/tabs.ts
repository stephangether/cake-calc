import { BasketIcon, BookIcon, CakeIcon, SaveIcon } from './Icons'

/** Die Hauptbereiche der App – Reihenfolge = Reihenfolge in der Tabbar. */
export const TABS = [
  { to: '/torte', label: 'Torten', title: 'Torten', Icon: CakeIcon },
  { to: '/rezepte', label: 'Rezepte', title: 'Grundrezepte', Icon: BookIcon },
  { to: '/zutaten', label: 'Zutaten', title: 'Zutaten & Preise', Icon: BasketIcon },
  { to: '/sichern', label: 'Sichern', title: 'Sicherung', Icon: SaveIcon },
] as const

export const findTab = (pathname: string) => TABS.find((t) => pathname.startsWith(t.to))
