import { formatEuro } from './format'
import { recipeShape, suggestPortions, surface, volume, type Shape } from './geometry'
import type { AppData, Cake, Ingredient, Recipe, Scaling } from './types'

export const indexById = <T extends { id: string }>(items: T[]) => new Map(items.map((x) => [x.id, x]))

export function ingredientCost(ingredient: Ingredient | undefined, amount: number): number {
  if (!ingredient || !(ingredient.packAmount > 0)) return 0
  return (ingredient.packPrice / ingredient.packAmount) * amount
}

/** Ganze Stück: 7,8 Eier → 8, 0,3 Eier → 1, 0 → 0 */
export const wholePieces = (n: number) => (n > 0 ? Math.max(1, Math.round(n)) : 0)

/** Tatsächlich verwendete Menge – Stückzutaten (Eier …) immer in ganzen Stück. */
export const usedAmount = (ingredient: Ingredient, amount: number) =>
  ingredient.unit === 'Stk' ? wholePieces(amount) : amount

export const recipeCost = (recipe: Recipe, ingredients: Map<string, Ingredient>) =>
  recipe.items.reduce((sum, it) => {
    const ingredient = ingredients.get(it.ingredientId)
    return ingredient ? sum + ingredientCost(ingredient, usedAmount(ingredient, it.amount)) : sum
  }, 0)

/** Faktor, mit dem die Mengen eines Grundrezepts für einen Stock multipliziert werden. */
export function scaleFactor(tier: Shape, recipe: Recipe | undefined, percent = 100): number {
  if (!recipe) return 0
  const base = recipeShape(recipe)
  const [target, reference] =
    recipe.scaling === 'surface' ? [surface(tier), surface(base)] : [volume(tier), volume(base)]
  return reference > 0 ? (target / reference) * (percent / 100) : 0
}

export const roundUpToHalf = (n: number) => Math.ceil(n * 2 - 1e-9) / 2 || 0 // `|| 0` vermeidet −0

export interface PartCalculation {
  factor: number
  cost: number
  scaling: Scaling | null
}

export interface TierCalculation {
  cost: number
  parts: PartCalculation[]
}

export interface NeedLine {
  ingredient: Ingredient
  amount: number
  cost: number
  /** benötigte Packungen (aufgerundet) */
  packs: number
}

export interface CakeCalculation {
  tiers: TierCalculation[]
  needs: NeedLine[]
  ingredients: number
  energy: number
  extras: number
  labor: number
  cost: number
  profit: number
  vat: number
  /** Aufschlag durch Aufrunden des Endpreises */
  rounding: number
  total: number
  portions: number
  perPiece: number
  suggestedPortions: number
}

export function calculateCake(cake: Cake, data: Pick<AppData, 'ingredients' | 'recipes'>): CakeCalculation {
  const ingredientsById = indexById(data.ingredients)
  const recipesById = indexById(data.recipes)
  const need = new Map<string, number>()

  const tiers = cake.tiers.map((tier): TierCalculation => {
    const parts = tier.parts.map((part): PartCalculation => {
      const recipe = recipesById.get(part.recipeId)
      const factor = scaleFactor(tier, recipe, part.percent)
      let cost = 0
      for (const item of recipe?.items ?? []) {
        const ingredient = ingredientsById.get(item.ingredientId)
        if (!ingredient) continue
        const amount = usedAmount(ingredient, item.amount * factor)
        cost += ingredientCost(ingredient, amount)
        need.set(ingredient.id, (need.get(ingredient.id) ?? 0) + amount)
      }
      return { factor, cost, scaling: recipe?.scaling ?? null }
    })
    let cost = parts.reduce((s, p) => s + p.cost, 0)
    for (const item of tier.items) {
      const ingredient = ingredientsById.get(item.ingredientId)
      if (!ingredient) continue
      const amount = usedAmount(ingredient, item.amount)
      cost += ingredientCost(ingredient, amount)
      need.set(ingredient.id, (need.get(ingredient.id) ?? 0) + amount)
    }
    return { cost, parts }
  })

  const needs = [...need]
    .filter(([, amount]) => amount > 0)
    .map(([id, amount]): NeedLine => {
      const ingredient = ingredientsById.get(id)!
      const packs = ingredient.packAmount > 0 ? Math.ceil(amount / ingredient.packAmount - 1e-9) : 0
      return { ingredient, amount, cost: ingredientCost(ingredient, amount), packs }
    })
    .sort((a, b) => b.cost - a.cost)

  const ingredients = tiers.reduce((s, t) => s + t.cost, 0)
  const energy = (cake.ovenMinutes / 60) * cake.ovenKw * cake.kwhPrice
  const extras = energy + cake.packaging + cake.decoration + cake.misc
  const labor = cake.laborHours * cake.hourlyRate
  const cost = ingredients + extras + labor
  const profit = (cost * cake.marginPercent) / 100
  const net = cost + profit
  const vat = (net * cake.vatPercent) / 100
  const exact = net + vat
  const total = cake.roundToHalf ? roundUpToHalf(exact) : exact
  const portions = Math.max(1, Math.round(cake.portions) || 1)

  return {
    tiers,
    needs,
    ingredients,
    energy,
    extras,
    labor,
    cost,
    profit,
    vat,
    rounding: total - exact,
    total,
    portions,
    perPiece: total / portions,
    suggestedPortions: suggestPortions(cake.tiers),
  }
}

/** Grundpreis zum Vergleichen: € je kg, l oder Stück */
export function unitPrice(i: Ingredient): string {
  if (!(i.packAmount > 0)) return '–'
  const p = i.packPrice / i.packAmount
  if (i.unit === 'g') return `${formatEuro(p * 1000)} / kg`
  if (i.unit === 'ml') return `${formatEuro(p * 1000)} / l`
  return `${formatEuro(p)} / Stk`
}
