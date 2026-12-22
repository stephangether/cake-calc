import type { ReactNode } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { AppBar } from './components/AppBar'
import { TabBar } from './components/TabBar'
import { UndoToast } from './components/UndoToast'
import type { AppState } from './domain/types'
import { BackupPage } from './pages/BackupPage'
import { CakeDetailPage } from './pages/cake/CakeDetailPage'
import { CakesPage } from './pages/CakesPage'
import { IngredientsPage } from './pages/IngredientsPage'
import { RecipesPage } from './pages/RecipesPage'
import { StoreProvider } from './state/store'

/**
 * App-Hülle: Kopfleiste und Tabbar stehen fest, nur der Inhalt dazwischen scrollt.
 * Jeder Bereich hat seinen eigenen Scroll-Container (`key`), damit er beim Wechsel oben beginnt.
 */
export function AppShell() {
  return (
    <div className="app">
      <AppBar />
      <Routes>
        <Route path="/torte" element={<Content key="torten"><CakesPage /></Content>} />
        <Route path="/torte/:cakeId/*" element={<Content key="torte"><CakeDetailPage /></Content>} />
        <Route path="/rezepte/:recipeId?" element={<Content key="rezepte"><RecipesPage /></Content>} />
        <Route path="/zutaten" element={<Content key="zutaten"><IngredientsPage /></Content>} />
        <Route path="/sichern" element={<Content key="sichern"><BackupPage /></Content>} />
        <Route path="*" element={<Navigate to="/torte" replace />} />
      </Routes>
      <TabBar />
      <UndoToast />
    </div>
  )
}

function Content({ children }: { children: ReactNode }) {
  return <div className="content">{children}</div>
}

/** HashRouter, damit Unterseiten auf GitHub Pages ohne Server-Konfiguration funktionieren. */
export default function App({ initialState }: { initialState?: AppState }) {
  return (
    <HashRouter>
      <StoreProvider initialState={initialState}>
        <AppShell />
      </StoreProvider>
    </HashRouter>
  )
}
