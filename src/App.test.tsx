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
    expect(within(nav).getByRole('link', { name: /Torte/ })).toHaveClass('active')
    expect(screen.getByRole('heading', { name: 'Stockwerke' })).toBeInTheDocument()

    await user.click(within(nav).getByRole('link', { name: /Grundrezepte/ }))
    expect(screen.getByRole('button', { name: '+ Neues Grundrezept' })).toBeInTheDocument()

    await user.click(within(nav).getByRole('link', { name: /Zutaten/ }))
    expect(screen.getByRole('heading', { name: /Zutaten & Einkaufspreise/ })).toBeInTheDocument()

    await user.click(within(nav).getByRole('link', { name: /Sichern/ }))
    expect(screen.getByRole('heading', { name: 'Sicherung exportieren' })).toBeInTheDocument()
  })

  it('zeigt den Titel des aktuellen Bereichs in der Kopfleiste und im Fenstertitel', async () => {
    const user = renderApp()
    const appbar = screen.getByRole('banner')
    expect(within(appbar).getByRole('heading', { level: 1 })).toHaveTextContent('Torte kalkulieren')
    expect(document.title).toBe('Torte kalkulieren · Tortenrechner')
    await user.click(screen.getByRole('link', { name: /Zutaten/ }))
    expect(within(appbar).getByRole('heading', { level: 1 })).toHaveTextContent('Zutaten & Preise')
  })

  it('zeigt einen Hinweis am Sichern-Tab, sobald etwas geändert wurde', async () => {
    const user = renderApp()
    expect(screen.queryByLabelText('Änderungen seit der letzten Sicherung')).not.toBeInTheDocument()
    await user.type(screen.getByLabelText('Name der Torte'), '!')
    expect(screen.getByLabelText('Änderungen seit der letzten Sicherung')).toBeInTheDocument()
  })
})

describe('Torte', () => {
  it('erhöht den Preis, wenn ein Stockwerk dazukommt', async () => {
    const user = renderApp()
    const before = total()
    await user.click(screen.getByRole('button', { name: '+ Stockwerk' }))
    expect(screen.getByRole('region', { name: 'Stock 2' })).toBeInTheDocument()
    expect(total()).toBeGreaterThan(before)
  })

  it('rechnet neu, wenn der Durchmesser geändert wird (mit Dezimalkomma)', async () => {
    const user = renderApp()
    const before = total()
    const diameter = within(screen.getByRole('region', { name: 'Stock 1' })).getByLabelText('Durchmesser (cm)')
    await user.clear(diameter)
    await user.type(diameter, '30,5')
    expect(diameter).toHaveValue('30,5')
    expect(total()).toBeGreaterThan(before)
  })

  it('zeigt Länge und Breite für eckige Stöcke', async () => {
    const user = renderApp()
    const tier = screen.getByRole('region', { name: 'Stock 1' })
    await user.selectOptions(within(tier).getByLabelText('Form'), 'rect')
    expect(within(tier).getByLabelText('Länge (cm)')).toHaveValue('26')
    expect(within(tier).queryByLabelText('Durchmesser (cm)')).not.toBeInTheDocument()
  })

  it('übernimmt die vorgeschlagene Stückzahl', async () => {
    const user = renderApp()
    await user.clear(screen.getByLabelText('Stücke / Portionen'))
    await user.type(screen.getByLabelText('Stücke / Portionen'), '3')
    await user.click(screen.getByRole('button', { name: 'übernehmen' }))
    expect(screen.getByLabelText('Stücke / Portionen')).toHaveValue('16')
  })

  it('legt neue Torten an und wechselt zwischen ihnen', async () => {
    const user = renderApp()
    await user.click(screen.getByRole('button', { name: '+ Neue Torte' }))
    expect(screen.getByLabelText('Name der Torte')).toHaveValue('Neue Torte')
    await user.selectOptions(screen.getByLabelText('Gespeicherte Torten'), screen.getByRole('option', { name: 'Erdbeer-Sahnetorte' }))
    expect(screen.getByLabelText('Name der Torte')).toHaveValue('Erdbeer-Sahnetorte')
  })

  it('kopiert die Kalkulation in die Zwischenablage', async () => {
    const user = renderApp()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    await user.click(screen.getByRole('button', { name: 'Kalkulation kopieren' }))
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Kalkulation: Erdbeer-Sahnetorte'))
    expect(await screen.findByText('In die Zwischenablage kopiert.')).toBeInTheDocument()
  })

  it('speichert Änderungen im Browser', async () => {
    const user = renderApp()
    await user.clear(screen.getByLabelText('Name der Torte'))
    await user.type(screen.getByLabelText('Name der Torte'), 'Gespeichert')
    await waitFor(() => expect(localStorage.getItem(STORAGE_KEY)).toContain('"name":"Gespeichert"'))
  })
})

describe('Zutaten → Torte', () => {
  it('ein neuer Einkaufspreis ändert den Tortenpreis', async () => {
    const user = renderApp()
    const before = total()
    await user.click(screen.getByRole('link', { name: /Zutaten/ }))
    const price = screen.getByLabelText('Packungspreis Erdbeeren')
    await user.clear(price)
    await user.type(price, '9,99')
    await user.click(screen.getByRole('link', { name: /Torte/ }))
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
  it('zeigt die Kosten bei Grundgröße und rechnet bei Mengenänderung neu', async () => {
    const user = renderApp('#/rezepte')
    const before = euro(screen.getByTestId('recipe-cost').textContent)
    const amount = screen.getAllByLabelText('Menge')[0]
    await user.clear(amount)
    await user.type(amount, '12')
    expect(euro(screen.getByTestId('recipe-cost').textContent)).toBeGreaterThan(before)
  })

  it('löscht ein Rezept erst nach Bestätigung', async () => {
    const user = renderApp('#/rezepte')
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    const name = (screen.getByLabelText('Name') as HTMLInputElement).value
    await user.click(screen.getByRole('button', { name: 'Grundrezept löschen' }))
    expect(screen.getByRole('button', { name: new RegExp(name.replace(/[()]/g, '\\$&')) })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Grundrezept löschen' }))
    expect(confirm).toHaveBeenLastCalledWith(expect.stringContaining('in 1 Torte(n) verwendet'))
    expect(screen.queryByRole('button', { name: new RegExp(name.replace(/[()]/g, '\\$&')) })).not.toBeInTheDocument()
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

    await user.click(screen.getByRole('link', { name: /Torte/ }))
    expect(screen.getByLabelText('Name der Torte')).toHaveValue('Aus der Sicherung')
  })

  it('meldet ungültige Dateien', async () => {
    const user = renderApp('#/sichern')
    await user.upload(screen.getByLabelText('Datei auswählen'), new File(['{kaputt'], 'x.json', { type: 'application/json' }))
    await user.click(screen.getByRole('button', { name: 'Importieren' }))
    expect(await screen.findByText('Die Datei ist keine gültige JSON-Datei.')).toBeInTheDocument()
  })
})
