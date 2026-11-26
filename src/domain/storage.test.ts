import { describe, expect, it } from 'vitest'
import { LEGACY_KEYS, loadState, saveState, STORAGE_KEY } from './storage'

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    data,
  }
}

describe('loadState', () => {
  it('startet ohne gespeicherte Daten mit den Beispieldaten', () => {
    const s = loadState(memoryStorage())
    expect(s.cakes.length).toBeGreaterThan(0)
    expect(s.recipes.length).toBeGreaterThan(0)
    expect(s.dirty).toBe(false)
  })

  it('lädt gespeicherte Daten unverändert wieder', () => {
    const storage = memoryStorage()
    const s = loadState(storage)
    s.cakes[0].name = 'Gespeichert'
    saveState(s, storage)
    expect(loadState(storage)).toEqual(s)
  })

  it('übernimmt Daten der Vorversion (v2) und markiert sie zum Sichern', () => {
    const v2 = { v: 2, ingredients: [], recipes: [], cakes: [{ id: 'k', name: 'Alt', tiers: [] }], cur: 'k' }
    const s = loadState(memoryStorage({ [LEGACY_KEYS.v2]: JSON.stringify(v2) }))
    expect(s.cakes[0].name).toBe('Alt')
    expect(s.currentCakeId).toBe('k')
    expect(s.dirty).toBe(true)
  })

  it('übernimmt Daten der ersten Version (v1)', () => {
    const v1 = { cur: { name: 'Uralt', ings: [{ n: 'Mehl', p: 1, a: 1000, u: 100, e: 'g' }] }, saved: {} }
    expect(loadState(memoryStorage({ [LEGACY_KEYS.v1]: JSON.stringify(v1) })).cakes[0].name).toBe('Uralt')
  })

  it('bevorzugt das aktuelle Format vor älteren', () => {
    const storage = memoryStorage({
      [STORAGE_KEY]: JSON.stringify({ cakes: [{ name: 'Neu' }], recipes: [], ingredients: [] }),
      [LEGACY_KEYS.v2]: JSON.stringify({ cakes: [{ name: 'Alt' }], recipes: [], ingredients: [] }),
    })
    expect(loadState(storage).cakes[0].name).toBe('Neu')
  })

  it('übersteht kaputte Daten und fehlenden Speicher', () => {
    expect(loadState(memoryStorage({ [STORAGE_KEY]: '{kaputt' })).cakes.length).toBeGreaterThan(0)
    expect(loadState(null).cakes.length).toBeGreaterThan(0)
  })
})

describe('saveState', () => {
  it('ignoriert Fehler beim Speichern (z. B. Speicher voll)', () => {
    const failing = { getItem: () => null, setItem: () => { throw new Error('QuotaExceeded') } }
    expect(() => saveState(loadState(null), failing)).not.toThrow()
  })
})
