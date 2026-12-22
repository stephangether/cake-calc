/**
 * Bringt beliebige gespeicherte oder importierte Daten in das aktuelle Format.
 *
 * Unterstützt:
 *  - v3: aktuelles Format (sprechende Feldnamen)
 *  - v2: Einzeldatei-Version mit Kurzschlüsseln (n, p, a, e, rid, pct …)
 *  - v1: allererste Version (ein Rezept direkt in der Torte)
 */
import { DEFAULT_SETTINGS, newCake, newTier, createId } from './factories'
import { parseNumber } from './format'
import { createSeedData } from './seed'
import {
  CATEGORIES,
  UNITS,
  type AppData,
  type AppState,
  type Cake,
  type CakeNumberField,
  type Category,
  type Ingredient,
  type Recipe,
  type RecipeItem,
  type Settings,
  type Tier,
  type TierShape,
  type Unit,
} from './types'

type Raw = Record<string, unknown>

export class InvalidDataError extends Error {}

export const isRecord = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const records = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter(isRecord) : [])

/** erster vorhandene Wert unter mehreren möglichen Schlüsseln (neu vor alt) */
function pick(o: Raw, ...keys: string[]): unknown {
  for (const k of keys) {
    const v = o[k]
    if (v !== undefined && v !== null && v !== '') return v
  }
  return undefined
}
const num = (v: unknown, fallback: number) => (v === undefined ? fallback : parseNumber(v))
const str = (v: unknown, fallback = '') => (v === undefined ? fallback : String(v))
const id = (v: unknown) => (v === undefined ? createId() : String(v))
const unit = (v: unknown): Unit => (UNITS.includes(v as Unit) ? (v as Unit) : 'g')
const tierShape = (v: unknown): TierShape => (v === 'rect' || v === 'eckig' ? 'rect' : v === 'sheet' ? 'sheet' : 'round')
const category = (v: unknown): Category => (CATEGORIES.includes(v as Category) ? (v as Category) : 'Sonstiges')

/** Ältere Daten kennen kein Stückgewicht – für Eier ist 60 g ein guter Richtwert. */
export const defaultPieceWeight = (name: string, u: Unit) => (u === 'Stk' && /^(ei|eier)\b/i.test(name.trim()) ? 60 : 0)

function normalizeIngredient(o: Raw): Ingredient {
  const name = str(pick(o, 'name', 'n'))
  const u = unit(pick(o, 'unit', 'e'))
  return {
    id: id(o.id),
    name,
    packPrice: num(pick(o, 'packPrice', 'p'), 0),
    packAmount: num(pick(o, 'packAmount', 'a'), 0),
    unit: u,
    pieceWeight: num(pick(o, 'pieceWeight'), defaultPieceWeight(name, u)),
  }
}

const normalizeItems = (v: unknown): RecipeItem[] =>
  records(v).map((it) => ({
    ingredientId: str(pick(it, 'ingredientId', 'ing')),
    amount: num(pick(it, 'amount', 'u'), 0),
  }))

function normalizeRecipe(o: Raw): Recipe {
  const scaling = pick(o, 'scaling', 'mode')
  const diameter = num(pick(o, 'diameter', 'd'), 26)
  return {
    id: id(o.id),
    name: str(o.name),
    category: category(pick(o, 'category', 'cat')),
    shape: tierShape(pick(o, 'shape')),
    diameter,
    length: num(pick(o, 'length'), diameter),
    width: num(pick(o, 'width'), diameter),
    height: num(pick(o, 'height', 'h'), 7),
    scaling: scaling === 'surface' || scaling === 'surf' ? 'surface' : 'volume',
    note: str(o.note),
    instructions: str(o.instructions),
    ovenTemperature: num(pick(o, 'ovenTemperature'), 0),
    bakeMinutes: num(pick(o, 'bakeMinutes'), 0),
    maxBatchMass: num(pick(o, 'maxBatchMass'), 0),
    items: normalizeItems(o.items),
  }
}

function normalizeTier(o: Raw): Tier {
  const diameter = num(pick(o, 'diameter', 'd'), 26)
  return {
    id: id(o.id),
    shape: tierShape(pick(o, 'shape')),
    diameter,
    length: num(pick(o, 'length', 'l'), diameter),
    width: num(pick(o, 'width', 'w'), diameter),
    height: num(pick(o, 'height', 'h'), 7),
    parts: records(o.parts).map((p) => ({
      recipeId: str(pick(p, 'recipeId', 'rid')),
      percent: num(pick(p, 'percent', 'pct'), 100),
    })),
    items: normalizeItems(o.items),
  }
}

/** aktuelle Felder → mögliche Altschlüssel */
const CAKE_FIELDS: [CakeNumberField, ...string[]][] = [
  ['portions'],
  ['ovenMinutes', 'ovenMin'],
  ['ovenKw'],
  ['kwhPrice', 'kwh'],
  ['packaging', 'pack'],
  ['decoration', 'deco'],
  ['misc'],
  ['laborHours', 'hours'],
  ['hourlyRate', 'rate'],
  ['marginPercent', 'margin'],
  ['vatPercent', 'vat'],
]

function applyCakeNumbers(cake: Cake, o: Raw) {
  for (const [field, ...legacy] of CAKE_FIELDS) cake[field] = num(pick(o, field, ...legacy), cake[field])
  const round = o.roundToHalf ?? o.round
  if (round !== undefined) cake.roundToHalf = Boolean(round)
}

function normalizeCake(o: Raw): Cake {
  const cake = newCake(str(o.name), records(o.tiers).map(normalizeTier))
  cake.id = id(o.id)
  applyCakeNumbers(cake, o)
  return cake
}

function normalizeSettings(v: unknown): Settings {
  const o = isRecord(v) ? v : {}
  return { maxBatchMass: num(pick(o, 'maxBatchMass'), DEFAULT_SETTINGS.maxBatchMass) }
}

export function normalizeData(raw: Raw): AppData {
  return {
    ingredients: records(raw.ingredients).map(normalizeIngredient),
    recipes: records(raw.recipes).map(normalizeRecipe),
    cakes: records(raw.cakes).map(normalizeCake),
    settings: normalizeSettings(raw.settings),
  }
}

const isV1 = (raw: unknown): raw is Raw => isRecord(raw) && isRecord(raw.cur) && !Array.isArray(raw.cakes)
const isDataLike = (raw: unknown): raw is Raw =>
  isRecord(raw) && Array.isArray(raw.ingredients) && Array.isArray(raw.recipes) && Array.isArray(raw.cakes)

/**
 * Version 1: jede Torte hatte ihre eigene Zutatenliste mit Preisen.
 * Jede Torte wird zu einem Grundrezept (26 × 7 cm) plus einer einstöckigen Torte,
 * die Kosten bleiben dadurch identisch.
 */
export function migrateV1(raw: Raw): AppData {
  const data = createSeedData()
  data.cakes = []
  const seen = new Set<string>()
  const old = [raw.cur, ...(isRecord(raw.saved) ? Object.values(raw.saved) : [])].filter(
    (c): c is Raw => isRecord(c) && Array.isArray(c.ings),
  )
  for (const c of old) {
    const key = JSON.stringify(c)
    if (seen.has(key)) continue
    seen.add(key)

    const items = records(c.ings)
      .filter((i) => i.n || i.u)
      .map((i) => {
        const name = str(i.n, 'Zutat').trim() || 'Zutat'
        const u = unit(i.e)
        let ingredient = data.ingredients.find((x) => x.name.toLowerCase() === name.toLowerCase() && x.unit === u)
        if (!ingredient) {
          ingredient = { id: createId(), name, packPrice: num(i.p, 0), packAmount: num(i.a, 0), unit: u, pieceWeight: defaultPieceWeight(name, u) }
          data.ingredients.push(ingredient)
        } else if (pick(i, 'p') !== undefined && pick(i, 'a') !== undefined) {
          ingredient.packPrice = num(i.p, 0)
          ingredient.packAmount = num(i.a, 0)
        }
        return { ingredientId: ingredient.id, amount: num(i.u, 0) }
      })

    const name = str(c.name).trim()
    const recipe: Recipe = {
      id: createId(),
      name: name || 'Rezept',
      category: 'Sonstiges',
      shape: 'round',
      diameter: 26,
      length: 26,
      width: 26,
      height: 7,
      scaling: 'volume',
      note: 'Aus der ersten Version übernommen – bitte Grundgröße prüfen.',
      instructions: '',
      ovenTemperature: 0,
      bakeMinutes: 0,
      maxBatchMass: 0,
      items,
    }
    data.recipes.push(recipe)
    const cake = newCake(name || 'Torte', [newTier(26, 7, [recipe.id])])
    applyCakeNumbers(cake, c)
    cake.roundToHalf = Boolean(c.round)
    data.cakes.push(cake)
  }
  return data.cakes.length ? data : createSeedData()
}

/** Beliebiges Format (v1–v3) → AppData; wirft InvalidDataError bei Unbekanntem. */
export function toAppData(raw: unknown): AppData {
  if (isV1(raw)) return migrateV1(raw)
  if (isDataLike(raw)) return normalizeData(raw)
  throw new InvalidDataError('Unbekanntes Datenformat')
}

export function normalizeState(raw: Raw): AppState {
  return {
    ...normalizeData(raw),
    lastExport: typeof raw.lastExport === 'string' ? raw.lastExport : null,
    dirty: Boolean(raw.dirty),
  }
}
