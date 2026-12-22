import { formatAmount, formatEuro, formatNumber } from './format'
import { describeShape, tierNames } from './geometry'
import { indexById, usedAmount, type CakeCalculation } from './pricing'
import type { AppData, Cake } from './types'

/** Kalkulation als Klartext – zum Kopieren, z. B. für ein Angebot. */
export function cakeSummary(cake: Cake, data: Pick<AppData, 'recipes' | 'ingredients'>, calc: CakeCalculation): string {
  const recipes = indexById(data.recipes)
  const ingredients = indexById(data.ingredients)
  const lines = [`Kalkulation: ${cake.name || 'Torte'} (${calc.portions} Stück)`, '']

  cake.tiers.forEach((tier, i) => {
    lines.push(`${tierNames(cake, [i])}: ${describeShape(tier)} – ${formatEuro(calc.tiers[i].cost)}`)
    tier.parts.forEach((part, j) => {
      const recipe = recipes.get(part.recipeId)
      if (recipe) lines.push(`  ${recipe.name} × ${formatNumber(calc.tiers[i].parts[j].factor, 2)}`)
    })
    for (const item of tier.items) {
      const ingredient = ingredients.get(item.ingredientId)
      if (ingredient) lines.push(`  ${ingredient.name}: ${formatAmount(usedAmount(ingredient, item.amount), ingredient.unit)}`)
    }
  })

  lines.push('', 'Zutatenbedarf:')
  for (const n of calc.needs)
    lines.push(`  ${n.ingredient.name}: ${formatAmount(n.amount, n.ingredient.unit)} = ${formatEuro(n.cost)}`)

  lines.push(
    `Zutaten gesamt: ${formatEuro(calc.ingredients)}`,
    `Nebenkosten (inkl. Strom ${formatEuro(calc.energy)}): ${formatEuro(calc.extras)}`,
    `Arbeitszeit (${formatNumber(cake.laborHours, 2)} h × ${formatEuro(cake.hourlyRate)}): ${formatEuro(calc.labor)}`,
    `Selbstkosten: ${formatEuro(calc.cost)}`,
    `Gewinn/Aufschlag: ${formatEuro(calc.profit + calc.rounding)}`,
  )
  if (calc.vat > 0) lines.push(`USt. ${formatNumber(cake.vatPercent, 1)} %: ${formatEuro(calc.vat)}`)
  lines.push('', `Verkaufspreis: ${formatEuro(calc.total)}  (${formatEuro(calc.perPiece)} pro Stück)`)
  return lines.join('\n')
}
