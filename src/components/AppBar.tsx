import { useEffect } from 'react'
import { Link, matchPath, useLocation } from 'react-router'
import { findCake, findRecipe } from '../domain/actions'
import { useStore } from '../state/useStore'
import { ChevronLeftIcon } from './Icons'
import { findTab } from './tabs'

const APP_NAME = 'Tortenrechner'
const logoUrl = `${import.meta.env.BASE_URL}logo.svg`

interface Back {
  to: string
  label: string
  /** nur auf schmalen Bildschirmen – auf dem iPad ist die Liste daneben sichtbar */
  narrowOnly?: boolean
}

function useHeader(): { title: string; back: Back | null } {
  const { pathname } = useLocation()
  const { state } = useStore()

  const cake = matchPath('/torte/:cakeId/*', pathname)
  if (cake) return { title: findCake(state, cake.params.cakeId)?.name || 'Torte', back: { to: '/torte', label: 'Torten' } }

  const recipe = matchPath('/rezepte/:recipeId', pathname)
  if (recipe)
    return {
      title: findRecipe(state, recipe.params.recipeId)?.name || 'Grundrezept',
      back: { to: '/rezepte', label: 'Rezepte', narrowOnly: true },
    }

  return { title: findTab(pathname)?.title ?? '', back: null }
}

/** Feste Kopfleiste wie in einer nativen App: Logo bzw. Zurück links, Titel mittig. */
export function AppBar() {
  const { title, back } = useHeader()

  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME
  }, [title])

  return (
    <header className="appbar">
      <div className="lead-cell">
        {back && (
          <Link to={back.to} className={`back${back.narrowOnly ? ' narrow-only' : ''}`}>
            <ChevronLeftIcon />
            {back.label}
          </Link>
        )}
        <div className={`brand${back ? (back.narrowOnly ? ' wide-only' : ' hidden-brand') : ''}`}>
          <img src={logoUrl} alt={APP_NAME} width={32} height={32} />
          <span aria-hidden="true">{APP_NAME}</span>
        </div>
      </div>
      <h1>{title}</h1>
      <div />
    </header>
  )
}
