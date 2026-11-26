import { beforeEach, describe, expect, it } from 'vitest'
import {
  addIngredient, addPart, addTier, createCake, createRecipe, deleteCake, deleteIngredient, deleteRecipe, duplicateCake,
  duplicateRecipe, duplicateTier, ingredientUsage, mergeIntoState, moveTier, recipeUsage, removePart, removeTier, replaceData,
} from './actions'
import { newTier } from './factories'
import { normalizeState } from './normalize'
import { createSeedData } from './seed'
import type { AppState } from './types'

let s: AppState
const cake = () => s.cakes.find((c) => c.id === s.currentCakeId)!
beforeEach(() => {
  s = normalizeState({ ...createSeedData() })
})

describe('Torten', () => {
  it('legt eine neue Torte an und wählt sie aus', () => {
    createCake(s)
    expect(s.cakes).toHaveLength(3)
    expect(cake().name).toBe('Neue Torte')
  })

  it('dupliziert eine Torte mit neuen IDs', () => {
    const original = cake()
    duplicateCake(s, original.id)
    const copy = cake()
    expect(copy.id).not.toBe(original.id)
    expect(copy.name).toBe(`${original.name} (Kopie)`)
    expect(copy.tiers[0].id).not.toBe(original.tiers[0].id)
    expect(copy.tiers[0].parts).toEqual(original.tiers[0].parts)
  })

  it('wählt nach dem Löschen eine andere Torte und legt bei Bedarf eine neue an', () => {
    deleteCake(s, s.cakes[0].id)
    expect(s.cakes).toHaveLength(1)
    expect(s.currentCakeId).toBe(s.cakes[0].id)
    deleteCake(s, s.cakes[0].id)
    expect(s.cakes).toHaveLength(1)
    expect(s.cakes[0].name).toBe('Neue Torte')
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
    createRecipe(s)
    expect(s.recipes.find((r) => r.id === s.currentRecipeId)).toMatchObject({ name: 'Neues Grundrezept', diameter: 26, height: 7 })
    const original = s.recipes[0]
    duplicateRecipe(s, original.id)
    expect(s.recipes.find((r) => r.id === s.currentRecipeId)).toMatchObject({ name: `${original.name} (Kopie)`, items: original.items })
  })

  it('entfernt ein gelöschtes Rezept aus allen Torten', () => {
    const recipe = s.recipes[0]
    expect(recipeUsage(s, recipe.id)).toHaveLength(1)
    deleteRecipe(s, recipe.id)
    expect(s.recipes.some((r) => r.id === recipe.id)).toBe(false)
    expect(recipeUsage(s, recipe.id)).toHaveLength(0)
    expect(s.currentRecipeId).toBe(s.recipes[0].id)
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
  it('ersetzt alle Daten und korrigiert die Auswahl', () => {
    const other = createSeedData()
    replaceData(s, other)
    expect(s.cakes).toEqual(other.cakes)
    expect(s.currentCakeId).toBe(other.cakes[0].id)
    expect(s.currentRecipeId).toBe(other.recipes[0].id)
  })

  it('führt zusammen, ohne die Auswahl zu verlieren', () => {
    const current = s.currentCakeId
    mergeIntoState(s, createSeedData())
    expect(s.currentCakeId).toBe(current)
  })
})
