import { DEFAULT_SIZE, SHEET_SIZE } from './geometry'
import type { Cake, Ingredient, Recipe, Settings, Tier } from './types'

export const DEFAULT_SETTINGS: Settings = { maxBatchMass: 2500 }

export const createId = () =>
  Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export const newIngredient = (patch: Partial<Ingredient> = {}): Ingredient => ({
  id: createId(),
  name: '',
  packPrice: 0,
  packAmount: 0,
  unit: 'g',
  pieceWeight: 0,
  ...patch,
})

export const newRecipe = (patch: Partial<Recipe> = {}): Recipe => ({
  id: createId(),
  name: 'Neues Grundrezept',
  category: 'Boden',
  shape: 'round',
  diameter: DEFAULT_SIZE.diameter,
  length: DEFAULT_SIZE.diameter,
  width: DEFAULT_SIZE.diameter,
  height: DEFAULT_SIZE.height,
  scaling: 'volume',
  note: '',
  instructions: '',
  ovenTemperature: 0,
  bakeMinutes: 0,
  maxBatchMass: 0,
  items: [],
  ...patch,
})

export const newTier = (diameter: number = DEFAULT_SIZE.diameter, height: number = DEFAULT_SIZE.height, recipeIds: string[] = []): Tier => ({
  id: createId(),
  shape: 'round',
  diameter,
  length: diameter,
  width: diameter,
  height,
  parts: recipeIds.map((recipeId) => ({ recipeId, percent: 100 })),
  items: [],
})

/** Blechkuchen: ein „Stock“ in Blechform */
export const newSheetTier = (): Tier => ({ ...newTier(), shape: 'sheet', ...SHEET_SIZE })

export const newCake = (name = 'Neue Torte', tiers: Tier[] = [newTier()]): Cake => ({
  id: createId(),
  name,
  portions: 12,
  tiers,
  ovenMinutes: 35,
  ovenKw: 2.5,
  kwhPrice: 0.3,
  packaging: 2.5,
  decoration: 3,
  misc: 1,
  laborHours: 3,
  hourlyRate: 12,
  marginPercent: 20,
  vatPercent: 0,
  roundToHalf: true,
})
