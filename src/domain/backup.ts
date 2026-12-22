import { InvalidDataError, toAppData } from './normalize'
import type { AppData, Ingredient } from './types'

export const BACKUP_APP = 'tortenrechner'
export const BACKUP_VERSION = 3

export interface Backup extends AppData {
  app: typeof BACKUP_APP
  version: typeof BACKUP_VERSION
  exportedAt: string
}

export class BackupError extends Error {}

export function createBackup(data: AppData, now = new Date()): Backup {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    ingredients: data.ingredients,
    recipes: data.recipes,
    cakes: data.cakes,
    settings: data.settings,
  }
}

export const backupFileName = (now = new Date()) => `tortenrechner-sicherung-${now.toISOString().slice(0, 10)}.json`

/** Liest eine Sicherungsdatei (auch aus älteren Versionen). */
export function parseBackup(text: string): AppData {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new BackupError('Die Datei ist keine gültige JSON-Datei.')
  }
  try {
    return toAppData(raw)
  } catch (e) {
    if (e instanceof InvalidDataError) throw new BackupError('Das ist keine Tortenrechner-Sicherung.')
    throw e
  }
}

/** Inhaltsvergleich ohne IDs – erkennt identische Einträge mit anderer ID. */
const signature = (x: object) => JSON.stringify(x, (key, value) => (key === 'id' ? undefined : value))
const sameIngredient = (a: Ingredient, b: Ingredient) =>
  a.unit === b.unit && a.name.trim().toLowerCase() === b.name.trim().toLowerCase()

/**
 * Führt eine Sicherung mit den aktuellen Daten zusammen:
 *  - gleiche ID → wird durch die Sicherung aktualisiert
 *  - Zutat mit gleichem Namen + Einheit → wird zusammengelegt (bestehender Preis bleibt)
 *  - inhaltlich identisches Rezept / identische Torte → wird nicht doppelt angelegt
 *  - alles andere kommt dazu
 *  - Einstellungen (z. B. Rührschüssel) bleiben die des aktuellen Geräts
 */
export function mergeData(current: AppData, incoming: AppData): AppData {
  const result: AppData = structuredClone(current)
  const inc: AppData = structuredClone(incoming)

  const ingredientIds = new Map<string, string>()
  for (const ingredient of inc.ingredients) {
    const index = result.ingredients.findIndex((x) => x.id === ingredient.id)
    if (index >= 0) {
      result.ingredients[index] = ingredient
      continue
    }
    const twin = result.ingredients.find((x) => sameIngredient(x, ingredient))
    if (twin) ingredientIds.set(ingredient.id, twin.id)
    else result.ingredients.push(ingredient)
  }
  const itemLists = [...inc.recipes, ...inc.cakes.flatMap((c) => c.tiers)]
  for (const { items } of itemLists)
    for (const item of items) item.ingredientId = ingredientIds.get(item.ingredientId) ?? item.ingredientId

  const recipeIds = new Map<string, string>()
  upsert(result.recipes, inc.recipes, recipeIds)
  for (const cake of inc.cakes)
    for (const tier of cake.tiers)
      for (const part of tier.parts) part.recipeId = recipeIds.get(part.recipeId) ?? part.recipeId
  upsert(result.cakes, inc.cakes)

  return result
}

function upsert<T extends { id: string }>(target: T[], incoming: T[], idMap?: Map<string, string>) {
  for (const item of incoming) {
    const index = target.findIndex((x) => x.id === item.id)
    if (index >= 0) {
      target[index] = item
      continue
    }
    const twin = target.find((x) => signature(x) === signature(item))
    if (twin) idMap?.set(item.id, twin.id)
    else target.push(item)
  }
}

export const describeCounts = (d: AppData) =>
  `${d.ingredients.length} Zutaten, ${d.recipes.length} Grundrezepte, ${d.cakes.length} Torten`
