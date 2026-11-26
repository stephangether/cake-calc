import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { TabBar } from './components/TabBar'
import type { AppState } from './domain/types'
import { BackupPage } from './pages/BackupPage'
import { CakePage } from './pages/cake/CakePage'
import { IngredientsPage } from './pages/IngredientsPage'
import { RecipesPage } from './pages/RecipesPage'
import { StoreProvider } from './state/store'

const logoUrl = `${import.meta.env.BASE_URL}logo.svg`

export function AppRoutes() {
  return (
    <>
      <header className="top">
        <div className="wrap">
          <div className="brand">
            <img src={logoUrl} alt="" width={40} height={40} />
            <span>Tortenrechner</span>
          </div>
          <h1>Was kostet meine Torte?</h1>
          <p className="lead">
            Grundrezepte einmal anlegen, Torten mit beliebig vielen Stöcken daraus zusammenstellen – Mengen und Preis
            rechnen sich automatisch um. Alles bleibt in diesem Browser gespeichert; sichere es regelmäßig als Datei.
          </p>
          <TabBar />
        </div>
      </header>
      <Routes>
        <Route path="/torte" element={<CakePage />} />
        <Route path="/rezepte" element={<RecipesPage />} />
        <Route path="/zutaten" element={<IngredientsPage />} />
        <Route path="/sichern" element={<BackupPage />} />
        <Route path="*" element={<Navigate to="/torte" replace />} />
      </Routes>
    </>
  )
}

/** HashRouter, damit Unterseiten auf GitHub Pages ohne Server-Konfiguration funktionieren. */
export default function App({ initialState }: { initialState?: AppState }) {
  return (
    <HashRouter>
      <StoreProvider initialState={initialState}>
        <AppRoutes />
      </StoreProvider>
    </HashRouter>
  )
}
