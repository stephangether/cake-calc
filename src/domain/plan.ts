/**
 * Backplan: Was muss für eine Torte wann und in welchen Portionen zubereitet werden?
 *
 *  - Böden werden für jeden Stock einzeln gerührt und gebacken (eigene Form).
 *  - Alles andere (Füllung, Creme, Überzug …) wird für die ganze Torte zusammen zubereitet.
 *  - Übersteigt die Teigmenge das Fassungsvermögen der Rührschüssel, wird auf mehrere
 *    gleich große Rührgänge aufgeteilt.
 */
import { newRecipe } from './factories'
import { indexById, scaleFactor, usedAmount, wholePieces } from './pricing'
import { CATEGORIES, type AppData, type Cake, type Ingredient, type Recipe, type Tier } from './types'

export interface PlanLine {
  ingredient: Ingredient
  /** Menge pro Rührgang */
  amount: number
}

export interface PlanStep {
  key: string
  recipe: Recipe
  /** betroffene Stöcke (Index, 0 = unten) */
  tierIndexes: number[]
  /** nur bei einzeln gebackenen Böden: der Stock, für den gebacken wird */
  tier: Tier | null
  /** Gesamtfaktor gegenüber der Grundgröße */
  factor: number
  /** gesamte Teig-/Massemenge in g (ml ≈ g) */
  mass: number
  /** max. Menge pro Rührgang in g (0 = unbegrenzt) */
  capacity: number
  batches: number
  lines: PlanLine[]
  /** Stückzutaten ohne Gewichtsangabe – Teigmenge ist dann zu niedrig */
  missingWeights: Ingredient[]
  /** direkt im Stock eingetragene Zutaten – kein Grundrezept, nichts umzurechnen */
  extra: boolean
}

export const isBakedSeparately = (r: Recipe) => r.category === 'Boden'

/** Gewicht einer Zutatenmenge in g; `null`, wenn bei Stückware das Stückgewicht fehlt. */
export function massOf(ingredient: Ingredient, amount: number): number | null {
  if (ingredient.unit === 'Stk') return ingredient.pieceWeight > 0 ? amount * ingredient.pieceWeight : null
  return amount // g, und ml mit Dichte ≈ 1
}

export function batchCount(mass: number, capacity: number): number {
  if (!(capacity > 0) || !(mass > 0)) return 1
  return Math.max(1, Math.ceil(mass / capacity - 1e-9))
}

export function bakingPlan(cake: Cake, data: Pick<AppData, 'recipes' | 'ingredients' | 'settings'>): PlanStep[] {
  const recipes = indexById(data.recipes)
  const ingredients = indexById(data.ingredients)

  /** gesammelte Mengen je Zutat – pro Stock bereits auf ganze Stück gerundet */
  type Entry = { key: string; recipe: Recipe; tierIndexes: number[]; tier: Tier | null; factor: number; totals: Map<string, number> }
  const entries: Entry[] = []
  const shared = new Map<string, Entry>()

  const addAmounts = (entry: Entry, recipe: Recipe, factor: number) => {
    for (const item of recipe.items) {
      const ingredient = ingredients.get(item.ingredientId)
      if (!ingredient) continue
      const amount = usedAmount(ingredient, item.amount * factor)
      entry.totals.set(ingredient.id, (entry.totals.get(ingredient.id) ?? 0) + amount)
    }
  }

  cake.tiers.forEach((tier, ti) => {
    tier.parts.forEach((part, pi) => {
      const recipe = recipes.get(part.recipeId)
      if (!recipe) return
      const factor = scaleFactor(tier, recipe, part.percent)
      if (!(factor > 0)) return
      let entry = isBakedSeparately(recipe) ? undefined : shared.get(recipe.id)
      if (entry) {
        entry.factor += factor
        if (!entry.tierIndexes.includes(ti)) entry.tierIndexes.push(ti)
      } else {
        const separate = isBakedSeparately(recipe)
        entry = { key: separate ? `${tier.id}-${pi}` : recipe.id, recipe, tierIndexes: [ti], tier: separate ? tier : null, factor, totals: new Map() }
        if (!separate) shared.set(recipe.id, entry)
        entries.push(entry)
      }
      addAmounts(entry, recipe, factor)
    })
  })

  const steps = entries.map(({ key, recipe, tierIndexes, tier, factor, totals }): PlanStep => {
    const missing = new Map<string, Ingredient>()
    let mass = 0
    for (const [id, amount] of totals) {
      const ingredient = ingredients.get(id)!
      const m = massOf(ingredient, amount)
      if (m === null) missing.set(id, ingredient)
      else mass += m
    }
    const capacity = recipe.maxBatchMass > 0 ? recipe.maxBatchMass : data.settings.maxBatchMass
    const batches = batchCount(mass, capacity)
    return {
      key,
      recipe,
      tierIndexes,
      tier,
      factor,
      mass,
      capacity,
      batches,
      lines: [...totals].map(([id, total]) => {
        const ingredient = ingredients.get(id)!
        const perBatch = total / batches
        return { ingredient, amount: ingredient.unit === 'Stk' ? wholePieces(perBatch) : perBatch }
      }),
      missingWeights: [...missing.values()],
      extra: false,
    }
  })

  cake.tiers.forEach((tier, ti) => {
    const totals = new Map<string, number>()
    for (const item of tier.items) {
      const ingredient = ingredients.get(item.ingredientId)
      const amount = ingredient ? usedAmount(ingredient, item.amount) : 0
      if (amount > 0) totals.set(ingredient!.id, (totals.get(ingredient!.id) ?? 0) + amount)
    }
    if (!totals.size) return
    const key = `extra-${tier.id}`
    steps.push({
      key,
      recipe: newRecipe({ id: key, name: 'Weitere Zutaten', category: 'Sonstiges' }),
      tierIndexes: [ti],
      tier,
      factor: 1,
      mass: 0,
      capacity: 0,
      batches: 1,
      lines: [...totals].map(([id, amount]) => ({ ingredient: ingredients.get(id)!, amount })),
      missingWeights: [],
      extra: true,
    })
  })

  // Reihenfolge: Böden zuerst (Stock für Stock), dann Füllungen, Cremes, Überzüge …
  const order = (s: PlanStep) => CATEGORIES.indexOf(s.recipe.category)
  return steps.map((s, i) => ({ s, i })).sort((a, b) => order(a.s) - order(b.s) || a.i - b.i).map(({ s }) => s)
}

/** Text einer Anleitung als Liste von Schritten (leere Zeilen und Aufzählungszeichen entfernt). */
export const instructionSteps = (text: string) =>
  text
    .split('\n')
    .map((l) => l.replace(/^\s*(?:\d+[.)]|[-•*])\s*/, '').trim())
    .filter(Boolean)
