/**
 * Zustandsänderungen. Jede Funktion verändert den übergebenen Entwurf (Draft)
 * direkt; der Store klont den Zustand vorher, sodass React immer ein neues Objekt bekommt.
 */
import { mergeData } from './backup'
import { createId, newCake, newIngredient, newRecipe, newTier } from './factories'
import type { AppData, AppState, Cake, Recipe } from './types'

export const findCake = (s: AppData, id: string) => s.cakes.find((c) => c.id === id)
export const findRecipe = (s: AppData, id: string | null) => s.recipes.find((r) => r.id === id)

export const recipeUsage = (s: AppData, recipeId: string): Cake[] =>
  s.cakes.filter((c) => c.tiers.some((t) => t.parts.some((p) => p.recipeId === recipeId)))

export const ingredientUsage = (s: AppData, ingredientId: string): Recipe[] =>
  s.recipes.filter((r) => r.items.some((it) => it.ingredientId === ingredientId))

/** Sorgt dafür, dass immer eine Torte existiert und die Auswahl gültig ist. */
export function ensureSelection(s: AppState) {
  if (!s.cakes.length) s.cakes.push(newCake())
  if (!s.cakes.some((c) => c.id === s.currentCakeId)) s.currentCakeId = s.cakes[0].id
  if (!s.recipes.some((r) => r.id === s.currentRecipeId)) s.currentRecipeId = s.recipes[0]?.id ?? null
}

/* ---------- Torten ---------- */

export function createCake(s: AppState) {
  const cake = newCake()
  s.cakes.push(cake)
  s.currentCakeId = cake.id
}

export function duplicateCake(s: AppState, cakeId: string) {
  const source = findCake(s, cakeId)
  if (!source) return
  const copy: Cake = structuredClone(source)
  copy.id = createId()
  copy.name = `${source.name || 'Torte'} (Kopie)`
  copy.tiers.forEach((t) => (t.id = createId()))
  s.cakes.push(copy)
  s.currentCakeId = copy.id
}

export function deleteCake(s: AppState, cakeId: string) {
  s.cakes = s.cakes.filter((c) => c.id !== cakeId)
  ensureSelection(s)
}

/** Neuer Stock oben drauf: 8 cm kleiner als der bisher oberste, mit denselben Rezepten. */
export function addTier(s: AppState, cakeId: string) {
  const cake = findCake(s, cakeId)
  if (!cake) return
  const top = cake.tiers.at(-1)
  if (!top) {
    cake.tiers.push(newTier())
    return
  }
  const shrink = (n: number) => Math.max(10, n - 8)
  cake.tiers.push({
    ...structuredClone(top),
    id: createId(),
    diameter: shrink(top.diameter),
    length: shrink(top.length),
    width: shrink(top.width),
  })
}

export function duplicateTier(s: AppState, cakeId: string, index: number) {
  const cake = findCake(s, cakeId)
  const tier = cake?.tiers[index]
  if (!cake || !tier) return
  cake.tiers.splice(index + 1, 0, { ...structuredClone(tier), id: createId() })
}

export function removeTier(s: AppState, cakeId: string, index: number) {
  findCake(s, cakeId)?.tiers.splice(index, 1)
}

/** delta +1 = nach oben, −1 = nach unten (Index 0 ist der unterste Stock) */
export function moveTier(s: AppState, cakeId: string, index: number, delta: 1 | -1) {
  const tiers = findCake(s, cakeId)?.tiers
  const target = index + delta
  if (!tiers || target < 0 || target >= tiers.length) return
  ;[tiers[index], tiers[target]] = [tiers[target], tiers[index]]
}

export function addPart(s: AppState, cakeId: string, tierIndex: number) {
  findCake(s, cakeId)?.tiers[tierIndex]?.parts.push({ recipeId: '', percent: 100 })
}

export function removePart(s: AppState, cakeId: string, tierIndex: number, partIndex: number) {
  findCake(s, cakeId)?.tiers[tierIndex]?.parts.splice(partIndex, 1)
}

/* ---------- Grundrezepte ---------- */

export function createRecipe(s: AppState) {
  const recipe = newRecipe()
  s.recipes.push(recipe)
  s.currentRecipeId = recipe.id
}

export function duplicateRecipe(s: AppState, recipeId: string) {
  const source = findRecipe(s, recipeId)
  if (!source) return
  const copy = { ...structuredClone(source), id: createId(), name: `${source.name} (Kopie)` }
  s.recipes.push(copy)
  s.currentRecipeId = copy.id
}

/** Löscht das Rezept und entfernt es aus allen Torten. */
export function deleteRecipe(s: AppState, recipeId: string) {
  for (const cake of s.cakes) for (const tier of cake.tiers) tier.parts = tier.parts.filter((p) => p.recipeId !== recipeId)
  s.recipes = s.recipes.filter((r) => r.id !== recipeId)
  ensureSelection(s)
}

/* ---------- Zutaten ---------- */

export function addIngredient(s: AppState, id = createId()) {
  s.ingredients.push(newIngredient({ id }))
  return id
}

/** Löscht die Zutat und entfernt sie aus allen Grundrezepten. */
export function deleteIngredient(s: AppState, ingredientId: string) {
  for (const r of s.recipes) r.items = r.items.filter((it) => it.ingredientId !== ingredientId)
  s.ingredients = s.ingredients.filter((i) => i.id !== ingredientId)
}

/* ---------- Sicherung ---------- */

export function replaceData(s: AppState, data: AppData) {
  s.ingredients = data.ingredients
  s.recipes = data.recipes
  s.cakes = data.cakes
  ensureSelection(s)
}

export function mergeIntoState(s: AppState, data: AppData) {
  replaceData(s, mergeData(s, data))
}
