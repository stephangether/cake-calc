import { describe, expect, it } from 'vitest'
import { newCake, newIngredient, newRecipe, newTier } from './factories'
import { roundShape } from './geometry'
import { calculateCake, indexById, ingredientCost, recipeCost, roundUpToHalf, scaleFactor, unitPrice, usedAmount, wholePieces } from './pricing'
import { createSeedData } from './seed'
import type { AppData, Cake } from './types'

const flour = newIngredient({ name: 'Mehl', packPrice: 1, packAmount: 1000, unit: 'g' })
const eggs = newIngredient({ name: 'Eier', packPrice: 3, packAmount: 10, unit: 'Stk' })
const fondant = newIngredient({ name: 'Fondant', packPrice: 5, packAmount: 500, unit: 'g' })

const sponge = newRecipe({
  name: 'Biskuit',
  items: [
    { ingredientId: flour.id, amount: 200 }, // 0,20 €
    { ingredientId: eggs.id, amount: 5 }, // 1,50 €
  ],
})
const cover = newRecipe({ name: 'Fondant', category: 'Überzug', scaling: 'surface', items: [{ ingredientId: fondant.id, amount: 500 }] })

/** Torte ohne Nebenkosten, Arbeit, Gewinn – nur Zutaten */
const bareCake = (patch: Partial<Cake> = {}): Cake => ({
  ...newCake('Test', [newTier(26, 7, [sponge.id])]),
  ovenMinutes: 0, packaging: 0, decoration: 0, misc: 0, laborHours: 0, marginPercent: 0, vatPercent: 0, roundToHalf: false,
  ...patch,
})
const data: AppData = { ingredients: [flour, eggs, fondant], recipes: [sponge, cover], cakes: [], settings: { maxBatchMass: 2500 } }

describe('ingredientCost', () => {
  it('rechnet anteilig vom Packungspreis', () => {
    expect(ingredientCost(flour, 250)).toBeCloseTo(0.25)
    expect(ingredientCost(eggs, 3)).toBeCloseTo(0.9)
  })
  it('ist 0 ohne Zutat oder ohne Packungsmenge', () => {
    expect(ingredientCost(undefined, 100)).toBe(0)
    expect(ingredientCost({ ...flour, packAmount: 0 }, 100)).toBe(0)
  })
})

describe('recipeCost', () => {
  it('summiert alle Zutaten und ignoriert gelöschte', () => {
    const withMissing = { ...sponge, items: [...sponge.items, { ingredientId: 'weg', amount: 99 }] }
    expect(recipeCost(withMissing, indexById(data.ingredients))).toBeCloseTo(1.7)
  })
})

describe('scaleFactor', () => {
  it('ist 1 bei gleicher Größe', () => {
    expect(scaleFactor(roundShape(26, 7), sponge)).toBeCloseTo(1)
  })
  it('skaliert Teige nach Volumen (doppelter Durchmesser → 4-fach)', () => {
    expect(scaleFactor(roundShape(52, 7), sponge)).toBeCloseTo(4)
  })
  it('skaliert Teige linear mit der Höhe', () => {
    expect(scaleFactor(roundShape(26, 14), sponge)).toBeCloseTo(2)
  })
  it('skaliert Überzüge nach Oberfläche', () => {
    const base = Math.PI * 13 ** 2 + Math.PI * 26 * 7
    const target = Math.PI * 9 ** 2 + Math.PI * 18 * 10
    expect(scaleFactor(roundShape(18, 10), cover)).toBeCloseTo(target / base)
  })
  it('berücksichtigt die Mengenanpassung in Prozent', () => {
    expect(scaleFactor(roundShape(26, 7), sponge, 50)).toBeCloseTo(0.5)
  })
  it('ist 0 ohne Rezept oder bei Grundgröße 0', () => {
    expect(scaleFactor(roundShape(26, 7), undefined)).toBe(0)
    expect(scaleFactor(roundShape(26, 7), { ...sponge, diameter: 0 })).toBe(0)
  })
})

describe('roundUpToHalf', () => {
  it.each([
    [10, 10],
    [10.01, 10.5],
    [10.5, 10.5],
    [10.51, 11],
    [0, 0],
  ])('%d → %d', (input, expected) => expect(roundUpToHalf(input)).toBe(expected))
  it('rundet Gleitkomma-Ungenauigkeiten nicht auf', () => {
    expect(roundUpToHalf(0.1 + 0.2 + 9.7)).toBe(10)
  })
})

describe('calculateCake', () => {
  it('berechnet die Zutatenkosten einer Grundgröße-Torte', () => {
    const r = calculateCake(bareCake(), data)
    expect(r.ingredients).toBeCloseTo(1.7)
    expect(r.total).toBeCloseTo(1.7)
    expect(r.tiers[0].parts[0]).toMatchObject({ factor: expect.closeTo(1), scaling: 'volume' })
  })

  it('summiert mehrere Stöcke und fasst den Zutatenbedarf zusammen', () => {
    const cake = bareCake({ tiers: [newTier(26, 7, [sponge.id]), newTier(26, 7, [sponge.id])] })
    const r = calculateCake(cake, data)
    expect(r.ingredients).toBeCloseTo(3.4)
    const eggsNeed = r.needs.find((n) => n.ingredient.id === eggs.id)!
    expect(eggsNeed.amount).toBeCloseTo(10)
    expect(eggsNeed.packs).toBe(1)
    expect(r.needs.map((n) => n.ingredient.name)).toEqual(['Eier', 'Mehl']) // nach Kosten sortiert
  })

  it('rundet die Packungsanzahl auf', () => {
    const cake = bareCake({ tiers: [newTier(26, 7, [sponge.id]), newTier(26, 7, [sponge.id]), newTier(26, 7, [sponge.id])] })
    expect(calculateCake(cake, data).needs.find((n) => n.ingredient.id === eggs.id)!.packs).toBe(2)
  })

  it('ignoriert gelöschte Rezepte', () => {
    const cake = bareCake({ tiers: [newTier(26, 7, ['gibt-es-nicht'])] })
    const r = calculateCake(cake, data)
    expect(r.ingredients).toBe(0)
    expect(r.tiers[0].parts[0]).toEqual({ factor: 0, cost: 0, scaling: null })
  })

  it('rechnet Strom, Nebenkosten, Arbeit, Aufschlag und USt.', () => {
    const cake = bareCake({
      ovenMinutes: 60, ovenKw: 2, kwhPrice: 0.5, // 1,00 € Strom
      packaging: 2, decoration: 3, misc: 0.3, // + 5,30 €
      laborHours: 2, hourlyRate: 10, // 20 €
      marginPercent: 10, vatPercent: 20,
    })
    const r = calculateCake(cake, data)
    expect(r.energy).toBeCloseTo(1)
    expect(r.extras).toBeCloseTo(6.3)
    expect(r.labor).toBe(20)
    expect(r.cost).toBeCloseTo(1.7 + 6.3 + 20)
    expect(r.profit).toBeCloseTo(2.8)
    expect(r.vat).toBeCloseTo(30.8 * 0.2)
    expect(r.total).toBeCloseTo(36.96)
    expect(r.rounding).toBeCloseTo(0)
  })

  it('rundet den Endpreis auf 50 Cent und weist die Differenz aus', () => {
    const r = calculateCake(bareCake({ roundToHalf: true }), data)
    expect(r.total).toBe(2)
    expect(r.rounding).toBeCloseTo(0.3)
  })

  it('teilt durch die Stückzahl (mindestens 1)', () => {
    expect(calculateCake(bareCake({ portions: 4, roundToHalf: true }), data).perPiece).toBe(0.5)
    expect(calculateCake(bareCake({ portions: 0 }), data).portions).toBe(1)
  })

  it('schlägt eine Stückzahl nach Volumen vor', () => {
    expect(calculateCake(bareCake(), data).suggestedPortions).toBe(16)
    expect(calculateCake(bareCake({ tiers: [newTier(26, 7), newTier(26, 7)] }), data).suggestedPortions).toBe(32)
  })

  it('liefert für die Beispieldaten plausible Werte', () => {
    const seed = createSeedData()
    for (const cake of seed.cakes) {
      const r = calculateCake(cake, seed)
      expect(r.ingredients).toBeGreaterThan(5)
      expect(r.total).toBeGreaterThan(r.cost)
      expect(r.tiers).toHaveLength(cake.tiers.length)
    }
  })
})

describe('unitPrice', () => {
  it('zeigt den Grundpreis je kg, l oder Stück', () => {
    const plain = (s: string) => s.replace(/\s/g, ' ')
    expect(plain(unitPrice(flour))).toBe('€ 1,00 / kg')
    expect(plain(unitPrice({ ...flour, unit: 'ml' }))).toBe('€ 1,00 / l')
    expect(plain(unitPrice(eggs))).toBe('€ 0,30 / Stk')
    expect(unitPrice({ ...flour, packAmount: 0 })).toBe('–')
  })
})

describe('ganze Stück', () => {
  it.each([
    [7.8, 8],
    [7.4, 7],
    [7.5, 8],
    [0.3, 1],
    [0, 0],
    [-1, 0],
  ])('wholePieces(%d) → %d', (input, expected) => expect(wholePieces(input)).toBe(expected))

  it('rundet nur Stückzutaten', () => {
    expect(usedAmount(eggs, 4.3)).toBe(4)
    expect(usedAmount(flour, 4.3)).toBe(4.3)
  })

  it('rechnet Eier im Zutatenbedarf und bei den Kosten in ganzen Stück', () => {
    // 5 Eier × Faktor 1,43 (Ø 26 cm, 10 cm hoch) = 7,14 → 7 Eier
    const cake = bareCake({ tiers: [newTier(26, 10, [sponge.id])] })
    const r = calculateCake(cake, data)
    const need = r.needs.find((n) => n.ingredient.id === eggs.id)!
    expect(need.amount).toBe(7)
    expect(need.cost).toBeCloseTo(2.1)
  })
})
