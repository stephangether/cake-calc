import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import { createBackup } from './domain/backup'
import { normalizeState } from './domain/normalize'
import { createSeedData } from './domain/seed'
import { STORAGE_KEY } from './domain/storage'

const euro = (text: string | null) => Number((text ?? '').replace(/[^\d,]/g, '').replace(',', '.'))
const total = () => euro(screen.getByTestId('total').textContent)

/** Öffnet eine Torte aus der Übersicht */
async function openCake(user: ReturnType<typeof userEvent.setup>, name = /Erdbeer-Sahnetorte/) {
  await user.click(screen.getByRole('link', { name }))
}

function renderApp(hash = '#/torte') {
  window.location.hash = hash
  const user = userEvent.setup()
  render(<App initialState={normalizeState({ ...createSeedData() })} />)
  return user
}

describe('Navigation', () => {
  it('leitet auf die Torte um und wechselt über die Tabbar', async () => {
    const user = renderApp('#/')
    const nav = screen.getByRole('navigation', { name: 'Hauptnavigation' })
    expect(within(nav).getByRole('link', { name: /Torten/ })).toHaveClass('active')
    expect(screen.getByRole('button', { name: /Neue Torte/ })).toBeInTheDocument()

    await user.click(within(nav).getByRole('link', { name: /Rezepte/ }))
    expect(screen.getByRole('button', { name: '+ Neues Grundrezept' })).toBeInTheDocument()

    await user.click(within(nav).getByRole('link', { name: /Zutaten/ }))
    expect(screen.getByRole('heading', { name: /Zutaten & Einkaufspreise/ })).toBeInTheDocument()

    await user.click(within(nav).getByRole('link', { name: /Sichern/ }))
    expect(screen.getByRole('heading', { name: 'Sicherung exportieren' })).toBeInTheDocument()
  })

  it('zeigt den Titel des aktuellen Bereichs in der Kopfleiste und im Fenstertitel', async () => {
    const user = renderApp()
    const appbar = screen.getByRole('banner')
    expect(within(appbar).getByRole('heading', { level: 1 })).toHaveTextContent('Torten')
    expect(document.title).toBe('Torten · Tortenrechner')
    await user.click(screen.getByRole('link', { name: /Zutaten/ }))
    expect(within(appbar).getByRole('heading', { level: 1 })).toHaveTextContent('Zutaten & Preise')
  })

  it('zeigt einen Hinweis am Sichern-Tab, sobald etwas geändert wurde', async () => {
    const user = renderApp()
    await openCake(user)
    expect(screen.queryByLabelText('Änderungen seit der letzten Sicherung')).not.toBeInTheDocument()
    await user.type(screen.getByLabelText('Name der Torte'), '!')
    expect(screen.getByLabelText('Änderungen seit der letzten Sicherung')).toBeInTheDocument()
  })
})

describe('Tortenübersicht', () => {
  it('zeigt alle Torten als Karten mit Preis', () => {
    renderApp()
    const card = screen.getByRole('link', { name: /Hochzeitstorte, 2 Stöcke/ })
    expect(card).toHaveTextContent('2 Stöcke · 40 Stück')
    expect(card).toHaveTextContent(/€ \d+,\d\d/)
  })

  it('öffnet eine Torte, zeigt ihren Namen als Titel und führt zurück', async () => {
    const user = renderApp()
    await openCake(user)
    const appbar = screen.getByRole('banner')
    expect(within(appbar).getByRole('heading', { level: 1 })).toHaveTextContent('Erdbeer-Sahnetorte')
    await user.click(within(appbar).getByRole('link', { name: /Torten/ }))
    expect(screen.getByRole('button', { name: /Neue Torte/ })).toBeInTheDocument()
  })

  it('legt eine neue Torte an und öffnet sie', async () => {
    const user = renderApp()
    await user.click(screen.getByRole('button', { name: /Neue Torte/ }))
    expect(screen.getByLabelText('Name der Torte')).toHaveValue('Neue Torte')
  })

  it('löscht eine Torte nach Bestätigung und kehrt zur Übersicht zurück', async () => {
    const user = renderApp()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    await openCake(user)
    await user.click(screen.getByRole('button', { name: 'Torte löschen' }))
    expect(screen.queryByRole('link', { name: /Erdbeer-Sahnetorte/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Hochzeitstorte/ })).toBeInTheDocument()
  })

  it('leitet bei unbekannter Torte zur Übersicht', () => {
    renderApp('#/torte/gibt-es-nicht')
    expect(screen.getByRole('button', { name: /Neue Torte/ })).toBeInTheDocument()
  })
})

describe('Torte', () => {
  it('erhöht den Preis, wenn ein Stockwerk dazukommt', async () => {
    const user = renderApp()
    await openCake(user)
    const before = total()
    await user.click(screen.getByRole('button', { name: '+ Stockwerk' }))
    expect(screen.getByRole('region', { name: 'Stock 2' })).toBeInTheDocument()
    expect(total()).toBeGreaterThan(before)
  })

  it('rechnet neu, wenn der Durchmesser geändert wird (mit Dezimalkomma)', async () => {
    const user = renderApp()
    await openCake(user)
    const before = total()
    const diameter = within(screen.getByRole('region', { name: 'Stock 1' })).getByLabelText('Durchmesser (cm)')
    await user.clear(diameter)
    await user.type(diameter, '30,5')
    expect(diameter).toHaveValue('30,5')
    expect(total()).toBeGreaterThan(before)
  })

  it('zeigt Länge und Breite für eckige Stöcke', async () => {
    const user = renderApp()
    await openCake(user)
    const tier = screen.getByRole('region', { name: 'Stock 1' })
    await user.selectOptions(within(tier).getByLabelText('Form'), 'rect')
    expect(within(tier).getByLabelText('Länge (cm)')).toHaveValue('26')
    expect(within(tier).queryByLabelText('Durchmesser (cm)')).not.toBeInTheDocument()
  })

  it('übernimmt die vorgeschlagene Stückzahl', async () => {
    const user = renderApp()
    await openCake(user)
    await user.clear(screen.getByLabelText('Stücke / Portionen'))
    await user.type(screen.getByLabelText('Stücke / Portionen'), '3')
    await user.click(screen.getByRole('button', { name: 'übernehmen' }))
    expect(screen.getByLabelText('Stücke / Portionen')).toHaveValue('16')
  })

  it('kopiert die Kalkulation in die Zwischenablage', async () => {
    const user = renderApp()
    await openCake(user)
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    await user.click(screen.getByRole('button', { name: 'Kalkulation kopieren' }))
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Kalkulation: Erdbeer-Sahnetorte'))
    expect(await screen.findByText('In die Zwischenablage kopiert.')).toBeInTheDocument()
  })

  it('speichert Änderungen im Browser', async () => {
    const user = renderApp()
    await openCake(user)
    await user.clear(screen.getByLabelText('Name der Torte'))
    await user.type(screen.getByLabelText('Name der Torte'), 'Gespeichert')
    await waitFor(() => expect(localStorage.getItem(STORAGE_KEY)).toContain('"name":"Gespeichert"'))
  })
})

describe('Zutaten → Torte', () => {
  it('ein neuer Einkaufspreis ändert den Tortenpreis', async () => {
    const user = renderApp('#/torte')
    await openCake(user)
    const before = total()
    await user.click(screen.getByRole('link', { name: /Zutaten/ }))
    const price = screen.getByLabelText('Packungspreis Erdbeeren')
    await user.clear(price)
    await user.type(price, '9,99')
    await user.click(screen.getByRole('link', { name: /Torten/ }))
    await openCake(user)
    expect(total()).toBeGreaterThan(before)
  })

  it('filtert die Zutatenliste', async () => {
    const user = renderApp('#/zutaten')
    await user.type(screen.getByLabelText('Suchen'), 'butt')
    expect(screen.getAllByLabelText('Zutat')).toHaveLength(1)
    expect(screen.getByDisplayValue('Butter')).toBeInTheDocument()
  })
})

describe('Grundrezepte', () => {
  it('öffnet ein Rezept aus der Liste und zeigt seinen Namen als Titel', async () => {
    const user = renderApp('#/rezepte')
    await user.click(screen.getByRole('link', { name: /Mascarpone-Creme/ }))
    expect(within(screen.getByRole('banner')).getByRole('heading', { level: 1 })).toHaveTextContent('Mascarpone-Creme')
    expect(screen.getByLabelText('Name')).toHaveValue('Mascarpone-Creme')
  })

  it('speichert Backdaten und Anleitung', async () => {
    const user = renderApp('#/rezepte')
    await user.click(screen.getByRole('button', { name: '+ Neues Grundrezept' }))
    await user.type(screen.getByLabelText('Ofentemperatur (°C)'), '180')
    await user.type(screen.getByLabelText(/Anleitung/), 'Vorheizen{enter}Rühren')
    expect(screen.getByLabelText('Ofentemperatur (°C)')).toHaveValue('180')
    expect(screen.getByLabelText(/Anleitung/)).toHaveValue('Vorheizen\nRühren')
  })

  it('zeigt die Kosten bei Grundgröße und rechnet bei Mengenänderung neu', async () => {
    const user = renderApp('#/rezepte')
    await user.click(screen.getByRole('link', { name: /Biskuit \(Wiener Masse\)/ }))
    const before = euro(screen.getByTestId('recipe-cost').textContent)
    const amount = screen.getAllByLabelText('Menge')[0]
    await user.clear(amount)
    await user.type(amount, '12')
    expect(euro(screen.getByTestId('recipe-cost').textContent)).toBeGreaterThan(before)
  })

  it('löscht ein Rezept erst nach Bestätigung', async () => {
    const user = renderApp('#/rezepte')
    await user.click(screen.getByRole('link', { name: /Mascarpone-Creme/ }))
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    await user.click(screen.getByRole('button', { name: 'Grundrezept löschen' }))
    expect(screen.getByLabelText('Name')).toHaveValue('Mascarpone-Creme')
    await user.click(screen.getByRole('button', { name: 'Grundrezept löschen' }))
    expect(confirm).toHaveBeenLastCalledWith(expect.stringContaining('in 1 Torte(n) verwendet'))
    expect(screen.queryByRole('link', { name: /Mascarpone-Creme/ })).not.toBeInTheDocument()
  })
})

describe('Backplan', () => {
  it('zeigt Böden pro Stock, gemeinsame Schritte und ganze Eier', async () => {
    const user = renderApp()
    await openCake(user, /Hochzeitstorte/)
    await user.click(screen.getByRole('link', { name: 'Backplan' }))
    const steps = screen.getAllByRole('article')
    expect(steps.map((a) => a.getAttribute('aria-label'))).toEqual([
      'Schritt 1: Schoko-Biskuit',
      'Schritt 2: Schoko-Biskuit',
      'Schritt 3: Mascarpone-Creme',
      'Schritt 4: Fondant-Eindeckung',
    ])
    expect(steps[0]).toHaveTextContent('Stock 1 · Form Ø 26 cm, 10 cm hoch')
    expect(steps[2]).toHaveTextContent('für Stock 1 + 2')
    expect(steps[0]).toHaveTextContent('175 °C')
    expect(within(steps[0]).getByText('Vorheizen', { exact: false })).toBeInTheDocument()
    expect(within(steps[0]).getByRole('cell', { name: /^\d+ Stk$/ })).toBeInTheDocument()
  })

  it('teilt bei kleiner Rührschüssel auf mehrere Rührgänge auf', async () => {
    const user = renderApp()
    await openCake(user)
    await user.click(screen.getByRole('link', { name: 'Backplan' }))
    const field = screen.getByLabelText(/Rührschüssel/)
    expect(screen.getAllByText(/1 Rührgang$/).length).toBeGreaterThan(0)
    await user.clear(field)
    await user.type(field, '500')
    expect(screen.getByText('Zutaten je Rührgang (3×)')).toBeInTheDocument()
  })
})

describe('Sichern', () => {
  it('lädt eine Sicherung herunter und merkt sich den Zeitpunkt', async () => {
    const user = renderApp('#/sichern')
    const createObjectURL = vi.fn(() => 'blob:test')
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    await user.click(screen.getByRole('button', { name: 'Sicherung herunterladen' }))
    expect(click).toHaveBeenCalled()
    expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob))
    expect(screen.getByTestId('last-export')).toHaveTextContent('alles gesichert')
  })

  it('importiert eine Sicherung und ersetzt die Daten', async () => {
    const user = renderApp('#/sichern')
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const data = createSeedData()
    data.cakes = [data.cakes[0]]
    data.cakes[0].name = 'Aus der Sicherung'
    const file = new File([JSON.stringify(createBackup(data))], 'sicherung.json', { type: 'application/json' })

    await user.upload(screen.getByLabelText('Datei auswählen'), file)
    await user.click(screen.getByRole('radio', { name: /Alles ersetzen/ }))
    await user.click(screen.getByRole('button', { name: 'Importieren' }))
    expect(await screen.findByText(/Ersetzt durch die Sicherung/)).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: /Torten/ }))
    expect(screen.getByRole('link', { name: /Aus der Sicherung/ })).toBeInTheDocument()
  })

  it('meldet ungültige Dateien', async () => {
    const user = renderApp('#/sichern')
    await user.upload(screen.getByLabelText('Datei auswählen'), new File(['{kaputt'], 'x.json', { type: 'application/json' }))
    await user.click(screen.getByRole('button', { name: 'Importieren' }))
    expect(await screen.findByText('Die Datei ist keine gültige JSON-Datei.')).toBeInTheDocument()
  })
})
