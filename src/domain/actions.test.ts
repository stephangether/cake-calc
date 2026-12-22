import { bakingPlan } from './plan'
import { calculateCake } from './pricing'
import { beforeEach, describe, expect, it } from 'vitest'
import { addIngredient, addItems, addPart, addTier, createCake, createRecipe, createSheetCake, deleteCake, deleteIngredient, deleteRecipe, describeUsage, duplicateCake, duplicateRecipe, duplicateTier, findCake, ingredientUsage, mergeIntoState, moveItem, moveTier, recipeUsage, removePart, removeTier, replaceData } from './actions'
import { newTier } from './factories'
import { normalizeState } from './normalize'
import { createSeedData } from './seed'
import type { AppState } from './types'

let s: AppState
let cakeId: string
const cake = () => s.cakes.find((c) => c.id === cakeId)!
beforeEach(() => {
  s = normalizeState({ ...createSeedData() })
  cakeId = s.cakes[0].id
})

describe('Torten', () => {
  it('legt eine neue Torte mit vorgegebener ID an', () => {
    expect(createCake(s, 'neu')).toBe('neu')
    expect(s.cakes).toHaveLength(3)
    expect(s.cakes.at(-1)).toMatchObject({ id: 'neu', name: 'Neue Torte' })
  })

  it('dupliziert eine Torte mit neuen IDs', () => {
    const original = cake()
    expect(duplicateCake(s, original.id, 'kopie')).toBe('kopie')
    const copy = s.cakes.find((c) => c.id === 'kopie')!
    expect(copy.id).not.toBe(original.id)
    expect(copy.name).toBe(`${original.name} (Kopie)`)
    expect(copy.tiers[0].id).not.toBe(original.tiers[0].id)
    expect(copy.tiers[0].parts).toEqual(original.tiers[0].parts)
  })

  it('löscht Torten – auch die letzte', () => {
    deleteCake(s, s.cakes[0].id)
    deleteCake(s, s.cakes[0].id)
    expect(s.cakes).toHaveLength(0)
  })

  it('ignoriert unbekannte IDs beim Duplizieren', () => {
    expect(duplicateCake(s, 'gibt-es-nicht')).toBeNull()
  })
})

describe('Stockwerke', () => {
  it('setzt einen neuen, 8 cm kleineren Stock mit gleichen Rezepten oben drauf', () => {
    const c = cake()
    addTier(s, c.id)
    const [bottom, top] = cake().tiers
    expect(top.diameter).toBe(bottom.diameter - 8)
    expect(top.parts).toEqual(bottom.parts)
    expect(top.id).not.toBe(bottom.id)
  })

  it('wird nie kleiner als 10 cm', () => {
    cake().tiers = [newTier(12, 7)]
    addTier(s, cake().id)
    expect(cake().tiers[1].diameter).toBe(10)
  })

  it('legt in einer leeren Torte einen Standard-Stock an', () => {
    cake().tiers = []
    addTier(s, cake().id)
    expect(cake().tiers[0]).toMatchObject({ diameter: 26, height: 7 })
  })

  it('verschiebt, dupliziert und entfernt Stöcke', () => {
    const id = cake().id
    addTier(s, id)
    const [a, b] = cake().tiers
    moveTier(s, id, 0, 1)
    expect(cake().tiers.map((t) => t.id)).toEqual([b.id, a.id])
    moveTier(s, id, 1, 1) // schon ganz oben → nichts passiert
    expect(cake().tiers.map((t) => t.id)).toEqual([b.id, a.id])
    duplicateTier(s, id, 0)
    expect(cake().tiers).toHaveLength(3)
    expect(cake().tiers[1].diameter).toBe(b.diameter)
    removeTier(s, id, 1)
    expect(cake().tiers.map((t) => t.id)).toEqual([b.id, a.id])
  })

  it('fügt Rezepte hinzu und entfernt sie', () => {
    const id = cake().id
    const before = cake().tiers[0].parts.length
    addPart(s, id, 0)
    expect(cake().tiers[0].parts.at(-1)).toEqual({ recipeId: '', percent: 100 })
    removePart(s, id, 0, 0)
    expect(cake().tiers[0].parts).toHaveLength(before)
  })
})

describe('Grundrezepte', () => {
  it('legt neue an und dupliziert', () => {
    createRecipe(s, 'neu')
    expect(s.recipes.find((r) => r.id === 'neu')).toMatchObject({ name: 'Neues Grundrezept', diameter: 26, height: 7, instructions: '' })
    const original = s.recipes[0]
    duplicateRecipe(s, original.id, 'kopie')
    expect(s.recipes.find((r) => r.id === 'kopie')).toMatchObject({ name: `${original.name} (Kopie)`, items: original.items, instructions: original.instructions })
  })

  it('entfernt ein gelöschtes Rezept aus allen Torten', () => {
    const recipe = s.recipes[0]
    expect(recipeUsage(s, recipe.id)).toHaveLength(1)
    deleteRecipe(s, recipe.id)
    expect(s.recipes.some((r) => r.id === recipe.id)).toBe(false)
    expect(recipeUsage(s, recipe.id)).toHaveLength(0)
  })
})

describe('Zutaten', () => {
  it('fügt mit vorgegebener ID hinzu', () => {
    addIngredient(s, 'neu')
    expect(s.ingredients.at(-1)).toMatchObject({ id: 'neu', name: '', unit: 'g' })
  })

  it('entfernt eine gelöschte Zutat aus allen Rezepten', () => {
    const eggs = s.ingredients.find((i) => i.name === 'Eier')!
    expect(ingredientUsage(s, eggs.id).length).toBeGreaterThan(0)
    deleteIngredient(s, eggs.id)
    expect(ingredientUsage(s, eggs.id)).toHaveLength(0)
    expect(s.ingredients.some((i) => i.id === eggs.id)).toBe(false)
  })
})

describe('Sicherung', () => {
  it('ersetzt alle Daten inklusive Einstellungen', () => {
    const other = { ...createSeedData(), settings: { maxBatchMass: 999 } }
    replaceData(s, other)
    expect(s.cakes).toEqual(other.cakes)
    expect(s.settings.maxBatchMass).toBe(999)
  })

  it('behält beim Zusammenführen die eigenen Einstellungen', () => {
    s.settings.maxBatchMass = 1800
    mergeIntoState(s, { ...createSeedData(), settings: { maxBatchMass: 999 } })
    expect(s.settings.maxBatchMass).toBe(1800)
    expect(s.cakes.find((c) => c.id === cakeId)).toBeTruthy()
  })
})

describe('Rezeptzutaten', () => {
  it('hängt mehrere Zutaten an und verschiebt sie', () => {
    const data = createSeedData()
    const recipe = data.recipes[0]
    recipe.items = []
    addItems(recipe.items, ['a', 'b', 'c'])
    moveItem(recipe.items, 2, 0)
    expect(recipe.items.map((i) => i.ingredientId)).toEqual(['c', 'a', 'b'])
    moveItem(recipe.items, 0, 5)
    expect(recipe.items.map((i) => i.ingredientId)).toEqual(['c', 'a', 'b'])
  })
})

describe('Blechkuchen', () => {
  it('wird mit Blechform und passender Stückzahl angelegt', () => {
    const data = createSeedData()
    const id = createSheetCake(data)
    const cake = findCake(data, id)!
    expect(cake.tiers[0]).toMatchObject({ shape: 'sheet', length: 40, width: 30, height: 2 })
    expect(cake.portions).toBe(24)
    addTier(data, id)
    expect(cake.tiers[1]).toMatchObject({ length: 40, width: 30 })
  })
})

describe('Zutaten direkt im Stock', () => {
  it('zählen zu Kosten und Backplan und verschwinden mit der Zutat', () => {
    const data = createSeedData()
    const cake = data.cakes[0]
    const cream = data.ingredients.find((i) => i.name === 'Schlagobers')!
    const before = calculateCake(cake, data)
    cake.tiers[0].items.push({ ingredientId: cream.id, amount: 250 })

    expect(calculateCake(cake, data).ingredients).toBeCloseTo(before.ingredients + cream.packPrice)
    const step = bakingPlan(cake, data).at(-1)!
    expect(step).toMatchObject({ extra: true, lines: [{ amount: 250 }] })

    addTier(data, cake.id)
    expect(cake.tiers[1].items).toEqual([])
    expect(describeUsage(data, cream.id)).toBe('3 Rezepte · 1 Torte')
    deleteIngredient(data, cream.id)
    expect(cake.tiers[0].items).toEqual([])
  })
})
