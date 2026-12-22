import { describe, expect, it } from 'vitest'
import { defaultPieceWeight, InvalidDataError, migrateV1, normalizeData, normalizeState, toAppData } from './normalize'
import { calculateCake } from './pricing'

/** Daten im Format der Einzeldatei-Version (v2, Kurzschlüssel) */
const v2 = {
  v: 2,
  ingredients: [{ id: 'i1', n: 'Mehl', p: '0,89', a: 1000, e: 'g' }, { id: 'i2', n: 'Eier', p: 3.49, a: 10, e: 'Stk' }],
  recipes: [{ id: 'r1', name: 'Biskuit', cat: 'Boden', d: 26, h: 7, mode: 'vol', note: 'x', items: [{ ing: 'i1', u: '180' }, { ing: 'i2', u: 6 }] },
    { id: 'r2', name: 'Fondant', cat: 'Überzug', d: 24, h: 8, mode: 'surf', items: [] }],
  cakes: [{ id: 'c1', name: 'Test', portions: '12', ovenMin: 35, ovenKw: 2.5, kwh: 0.3, pack: 2.5, deco: 3, misc: 1, hours: 3, rate: 12, margin: 20, vat: 0, round: false,
    tiers: [{ id: 't1', shape: 'eckig', d: 26, l: 30, w: 20, h: 6, parts: [{ rid: 'r1', pct: 50 }] }] }],
  cur: 'c1',
  recCur: 'r2',
  lastExport: '2026-11-01T10:00:00.000Z',
  dirty: true,
}

describe('normalizeData', () => {
  it('übersetzt das v2-Format mit Kurzschlüsseln', () => {
    const d = normalizeData(v2)
    expect(d.ingredients[0]).toEqual({ id: 'i1', name: 'Mehl', packPrice: 0.89, packAmount: 1000, unit: 'g', pieceWeight: 0 })
    expect(d.ingredients[1].pieceWeight).toBe(60) // Eier bekommen ein Standardgewicht
    expect(d.recipes[0]).toMatchObject({ category: 'Boden', diameter: 26, height: 7, scaling: 'volume', note: 'x', instructions: '', ovenTemperature: 0, bakeMinutes: 0, maxBatchMass: 0 })
    expect(d.settings).toEqual({ maxBatchMass: 2500 })
    expect(d.recipes[0].items).toEqual([{ ingredientId: 'i1', amount: 180 }, { ingredientId: 'i2', amount: 6 }])
    expect(d.recipes[1].scaling).toBe('surface')
    expect(d.cakes[0]).toMatchObject({ portions: 12, ovenMinutes: 35, kwhPrice: 0.3, packaging: 2.5, decoration: 3, laborHours: 3, hourlyRate: 12, marginPercent: 20, roundToHalf: false })
    expect(d.cakes[0].tiers[0]).toEqual({ id: 't1', shape: 'rect', diameter: 26, length: 30, width: 20, height: 6, parts: [{ recipeId: 'r1', percent: 50 }], items: [] })
  })

  it('ist idempotent für das aktuelle Format', () => {
    const once = normalizeData(v2)
    expect(normalizeData({ ...once })).toEqual(once)
  })

  it('ersetzt ungültige Werte durch sinnvolle Vorgaben', () => {
    const d = normalizeData({
      ingredients: [{ name: 'X', unit: 'kg', packPrice: 'abc' }, 'kaputt', null],
      recipes: [{ category: 'Unsinn' }],
      cakes: [{ tiers: [{ shape: 'oval', parts: [{}] }] }],
    })
    expect(d.ingredients).toHaveLength(1)
    expect(d.ingredients[0]).toMatchObject({ name: 'X', unit: 'g', packPrice: 0 })
    expect(d.ingredients[0].id).toBeTruthy()
    expect(d.recipes[0]).toMatchObject({ category: 'Sonstiges', diameter: 26, height: 7, scaling: 'volume', items: [] })
    expect(d.cakes[0].tiers[0]).toMatchObject({ shape: 'round', diameter: 26, height: 7, parts: [{ recipeId: '', percent: 100 }] })
    expect(d.cakes[0].roundToHalf).toBe(true)
  })
})

describe('normalizeState', () => {
  it('übernimmt den Sicherungsstatus aus v2', () => {
    expect(normalizeState(v2)).toMatchObject({ lastExport: '2026-11-01T10:00:00.000Z', dirty: true })
  })

  it('kommt mit leeren Daten zurecht', () => {
    const s = normalizeState({})
    expect(s).toMatchObject({ cakes: [], recipes: [], ingredients: [], lastExport: null, dirty: false, settings: { maxBatchMass: 2500 } })
  })
})

describe('migrateV1', () => {
  const v1 = {
    cur: {
      name: 'Omas Torte', portions: 10, ovenMin: 30, ovenKw: 2, kwh: 0.3, pack: 1, deco: 0, misc: 0, hours: 2, rate: 10, margin: 10, vat: 0, round: false,
      ings: [{ n: 'Mehl', p: 1, a: 1000, u: 200, e: 'g' }, { n: 'Safran', p: 5, a: 1, u: 1, e: 'g' }, { n: '', p: '', a: '', u: '', e: 'g' }],
    },
    saved: {},
  }

  it('macht aus jeder Torte ein Grundrezept plus einstöckige Torte – bei gleichen Kosten', () => {
    const d = migrateV1(v1)
    expect(d.cakes).toHaveLength(1)
    const cake = d.cakes[0]
    expect(cake).toMatchObject({ name: 'Omas Torte', portions: 10, laborHours: 2, hourlyRate: 10, roundToHalf: false })
    const recipe = d.recipes.find((r) => r.id === cake.tiers[0].parts[0].recipeId)!
    expect(recipe).toMatchObject({ name: 'Omas Torte', diameter: 26, height: 7 })
    expect(recipe.items).toHaveLength(2) // leere Zeile wird verworfen
    // Mehl 0,20 € (mit dem Preis aus v1, nicht dem Richtpreis) + Safran 5 €
    expect(calculateCake(cake, d).ingredients).toBeCloseTo(5.2)
  })

  it('legt unbekannte Zutaten neu an und nutzt bekannte weiter', () => {
    const d = migrateV1(v1)
    expect(d.ingredients.filter((i) => i.name === 'Mehl')).toHaveLength(1)
    expect(d.ingredients.find((i) => i.name === 'Safran')).toMatchObject({ packPrice: 5, packAmount: 1 })
  })

  it('übernimmt gespeicherte Torten ohne Duplikate', () => {
    const d = migrateV1({ cur: v1.cur, saved: { 'Omas Torte': v1.cur, Zweite: { ...v1.cur, name: 'Zweite' } } })
    expect(d.cakes.map((c) => c.name)).toEqual(['Omas Torte', 'Zweite'])
  })

  it('fällt auf die Beispieldaten zurück, wenn nichts zu übernehmen ist', () => {
    expect(migrateV1({ cur: { name: 'x' } }).cakes.length).toBeGreaterThan(0)
  })
})

describe('toAppData', () => {
  it('erkennt v1, v2 und v3', () => {
    expect(toAppData({ cur: { ings: [] } }).cakes.length).toBeGreaterThan(0)
    expect(toAppData(v2).cakes[0].id).toBe('c1')
    expect(toAppData(normalizeData(v2)).cakes[0].id).toBe('c1')
  })

  it.each([null, 42, 'text', [], { foo: 1 }, { ingredients: [] }])('lehnt %j ab', (raw) => {
    expect(() => toAppData(raw)).toThrow(InvalidDataError)
  })
})

describe('defaultPieceWeight', () => {
  it.each([
    ['Eier', 'Stk', 60],
    ['Ei', 'Stk', 60],
    ['eier (Größe M)', 'Stk', 60],
    ['Eiweiß', 'Stk', 0],
    ['Eier', 'g', 0],
    ['Zitrone', 'Stk', 0],
  ] as const)('%s (%s) → %d g', (name, unit, expected) => {
    expect(defaultPieceWeight(name, unit)).toBe(expected)
  })
})

describe('Form der Grundgröße', () => {
  const load = (recipe: object) => toAppData({ ingredients: [], recipes: [recipe], cakes: [] }).recipes[0]

  it('liest ältere Rezepte als rund und behält Blechmaße', () => {
    expect(load({ diameter: 24, height: 6 })).toMatchObject({ shape: 'round', diameter: 24, length: 24, width: 24 })
    expect(load({ shape: 'sheet', length: 40, width: 30, height: 4 })).toMatchObject({ shape: 'sheet', length: 40, width: 30 })
  })
})
