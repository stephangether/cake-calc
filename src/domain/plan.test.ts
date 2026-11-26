import { describe, expect, it } from 'vitest'
import { newCake, newIngredient, newRecipe, newTier } from './factories'
import { bakingPlan, batchCount, describeTiers, instructionSteps, massOf } from './plan'
import type { AppData } from './types'

const flour = newIngredient({ name: 'Mehl', unit: 'g' })
const cream = newIngredient({ name: 'Obers', unit: 'ml' })
const eggs = newIngredient({ name: 'Eier', unit: 'Stk', pieceWeight: 60 })
const lemons = newIngredient({ name: 'Zitronen', unit: 'Stk' }) // ohne Stückgewicht

const sponge = newRecipe({
  name: 'Biskuit',
  category: 'Boden',
  ovenTemperature: 175,
  bakeMinutes: 35,
  items: [{ ingredientId: eggs.id, amount: 6 }, { ingredientId: flour.id, amount: 180 }], // 360 g + 180 g = 540 g
})
const filling = newRecipe({ name: 'Creme', category: 'Creme', items: [{ ingredientId: cream.id, amount: 500 }] })
const cover = newRecipe({ name: 'Glasur', category: 'Überzug', scaling: 'surface', items: [{ ingredientId: cream.id, amount: 100 }] })

const data = (maxBatchMass = 2500): AppData => ({
  ingredients: [flour, cream, eggs, lemons],
  recipes: [sponge, filling, cover],
  cakes: [],
  settings: { maxBatchMass },
})

describe('massOf', () => {
  it('rechnet g und ml direkt, Stück über das Stückgewicht', () => {
    expect(massOf(flour, 200)).toBe(200)
    expect(massOf(cream, 250)).toBe(250)
    expect(massOf(eggs, 3)).toBe(180)
    expect(massOf(lemons, 2)).toBeNull()
  })
})

describe('batchCount', () => {
  it.each([
    [1000, 2500, 1],
    [2500, 2500, 1],
    [2501, 2500, 2],
    [6000, 2500, 3],
    [6000, 0, 1], // 0 = unbegrenzt
    [0, 2500, 1],
  ])('%d g bei %d g Schüssel → %d', (mass, cap, expected) => expect(batchCount(mass, cap)).toBe(expected))
})

describe('bakingPlan', () => {
  it('plant Böden für jeden Stock einzeln, Cremes und Überzüge gemeinsam', () => {
    const cake = newCake('T', [newTier(26, 7, [sponge.id, filling.id, cover.id]), newTier(18, 7, [sponge.id, filling.id, cover.id])])
    const plan = bakingPlan(cake, data())

    expect(plan.map((s) => [s.recipe.name, s.tierIndexes])).toEqual([
      ['Biskuit', [0]],
      ['Biskuit', [1]],
      ['Creme', [0, 1]],
      ['Glasur', [0, 1]],
    ])
    expect(plan[0].tier).toBe(cake.tiers[0])
    expect(plan[2].tier).toBeNull()
    expect(plan[0].factor).toBeCloseTo(1)
    expect(plan[1].factor).toBeCloseTo((18 / 26) ** 2)
    expect(plan[2].factor).toBeCloseTo(1 + (18 / 26) ** 2)
  })

  it('sortiert nach Kategorie – Böden zuerst', () => {
    const cake = newCake('T', [newTier(26, 7, [cover.id, filling.id, sponge.id])])
    expect(bakingPlan(cake, data()).map((s) => s.recipe.category)).toEqual(['Boden', 'Creme', 'Überzug'])
  })

  it('teilt auf mehrere Rührgänge auf, wenn die Schüssel zu klein ist', () => {
    // Ø 52 cm → Faktor 4 → 24 Eier (1440 g) + 720 g Mehl = 2160 g
    const cake = newCake('T', [newTier(52, 7, [sponge.id])])
    const [step] = bakingPlan(cake, data(1000))
    expect(step.mass).toBeCloseTo(2160)
    expect(step.batches).toBe(3)
    expect(step.lines.find((l) => l.ingredient.id === flour.id)!.amount).toBeCloseTo(240)
    expect(step.lines.find((l) => l.ingredient.id === eggs.id)!.amount).toBe(8)
  })

  it('verwendet die Schüsselgröße des Rezepts, wenn angegeben', () => {
    const own = { ...sponge, maxBatchMass: 300 }
    const cake = newCake('T', [newTier(26, 7, [own.id])])
    const [step] = bakingPlan(cake, { ...data(), recipes: [own] })
    expect(step.capacity).toBe(300)
    expect(step.batches).toBe(2)
  })

  it('gibt Eier immer in ganzen Stück an – auch pro Rührgang', () => {
    // Faktor 1,43 → 8,57 → 9 Eier; auf 2 Rührgänge → 4,5 → 5 je Rührgang
    const cake = newCake('T', [newTier(26, 10, [sponge.id])])
    const [one] = bakingPlan(cake, data())
    expect(one.lines.find((l) => l.ingredient.id === eggs.id)!.amount).toBe(9)
    const [two] = bakingPlan(cake, data(500))
    expect(two.batches).toBe(2)
    expect(two.lines.find((l) => l.ingredient.id === eggs.id)!.amount).toBe(5)
    for (const l of [...one.lines, ...two.lines]) if (l.ingredient.unit === 'Stk') expect(Number.isInteger(l.amount)).toBe(true)
  })

  it('meldet Stückzutaten ohne Gewicht', () => {
    const lemonCream = newRecipe({ category: 'Creme', items: [{ ingredientId: lemons.id, amount: 2 }, { ingredientId: cream.id, amount: 200 }] })
    const cake = newCake('T', [newTier(26, 7, [lemonCream.id])])
    const [step] = bakingPlan(cake, { ...data(), recipes: [lemonCream] })
    expect(step.missingWeights).toEqual([lemons])
    expect(step.mass).toBe(200)
  })

  it('überspringt gelöschte Rezepte und Mengen von 0 %', () => {
    const cake = newCake('T', [{ ...newTier(26, 7), parts: [{ recipeId: 'weg', percent: 100 }, { recipeId: sponge.id, percent: 0 }] }])
    expect(bakingPlan(cake, data())).toEqual([])
  })
})

describe('instructionSteps', () => {
  it('macht aus Zeilen Schritte und entfernt Nummern und Aufzählungszeichen', () => {
    expect(instructionSteps('1. Vorheizen\n\n- Rühren\n• Backen\n3) Kühlen\n  ')).toEqual(['Vorheizen', 'Rühren', 'Backen', 'Kühlen'])
  })
})

describe('describeTiers', () => {
  it('nummeriert Stöcke ab 1', () => {
    expect(describeTiers([0])).toBe('Stock 1')
    expect(describeTiers([0, 2])).toBe('Stock 1 + 3')
  })
})
