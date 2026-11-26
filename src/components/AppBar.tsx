import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { findTab } from './tabs'

const APP_NAME = 'Tortenrechner'
const logoUrl = `${import.meta.env.BASE_URL}logo.svg`

/** Feste Kopfleiste wie in einer nativen App: Logo links, Titel des aktuellen Bereichs mittig. */
export function AppBar() {
  const title = findTab(useLocation().pathname)?.title ?? ''

  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME
  }, [title])

  return (
    <header className="appbar">
      <div className="brand">
        <img src={logoUrl} alt={APP_NAME} width={32} height={32} />
        <span aria-hidden="true">{APP_NAME}</span>
      </div>
      <h1>{title}</h1>
      <div />
    </header>
  )
}
