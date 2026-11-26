import { newCake, newIngredient, newRecipe, newTier } from './factories'
import type { AppData, Category, Scaling, Unit } from './types'

/** Richtpreise – sollen durch die eigenen Einkaufspreise ersetzt werden. */
export const DEFAULT_INGREDIENTS: [name: string, packPrice: number, packAmount: number, unit: Unit][] = [
  ['Mehl', 0.89, 1000, 'g'],
  ['Zucker', 1.29, 1000, 'g'],
  ['Staubzucker', 1.49, 500, 'g'],
  ['Butter', 2.79, 250, 'g'],
  ['Eier', 3.49, 10, 'Stk'],
  ['Schlagobers', 1.49, 250, 'ml'],
  ['Mascarpone', 1.99, 250, 'g'],
  ['Topfen', 1.29, 250, 'g'],
  ['Frischkäse', 1.79, 200, 'g'],
  ['Kuvertüre / Schokolade', 2.49, 200, 'g'],
  ['Kakao', 2.99, 250, 'g'],
  ['Backpulver', 0.25, 16, 'g'],
  ['Vanillezucker', 0.25, 8, 'g'],
  ['Erdbeeren', 3.99, 500, 'g'],
  ['Gelatine', 1.19, 20, 'g'],
  ['Fondant', 4.99, 500, 'g'],
  ['Milch', 1.29, 1000, 'ml'],
  ['Nüsse gemahlen', 2.99, 200, 'g'],
  ['Marmelade', 2.49, 450, 'g'],
]

/** Beispieldaten für den ersten Start. */
export function createSeedData(): AppData {
  const ingredients = DEFAULT_INGREDIENTS.map(([name, packPrice, packAmount, unit]) =>
    newIngredient({ name, packPrice, packAmount, unit }),
  )
  const ing = (name: string) => ingredients.find((i) => i.name === name)!.id
  const recipe = (name: string, category: Category, scaling: Scaling, items: [string, number][], note = '') =>
    newRecipe({
      name,
      category,
      scaling,
      note,
      items: items.map(([n, amount]) => ({ ingredientId: ing(n), amount })),
    })

  const recipes = [
    recipe('Biskuit (Wiener Masse)', 'Boden', 'volume', [['Eier', 6], ['Zucker', 180], ['Mehl', 180], ['Butter', 40], ['Vanillezucker', 8]], 'Nach dem Auskühlen in 3 Böden schneiden.'),
    recipe('Schoko-Biskuit', 'Boden', 'volume', [['Eier', 6], ['Zucker', 180], ['Mehl', 140], ['Kakao', 40], ['Backpulver', 5]]),
    recipe('Erdbeer-Sahne-Füllung', 'Füllung', 'volume', [['Schlagobers', 750], ['Erdbeeren', 500], ['Zucker', 60], ['Gelatine', 10], ['Vanillezucker', 16]]),
    recipe('Mascarpone-Creme', 'Creme', 'volume', [['Mascarpone', 500], ['Schlagobers', 400], ['Staubzucker', 100], ['Vanillezucker', 16]]),
    recipe('Schoko-Ganache-Überzug', 'Überzug', 'surface', [['Kuvertüre / Schokolade', 300], ['Schlagobers', 150]]),
    recipe('Fondant-Eindeckung', 'Überzug', 'surface', [['Fondant', 900]], 'Menge inkl. Verschnitt.'),
  ]
  const rid = (name: string) => recipes.find((r) => r.name === name)!.id

  const strawberry = newCake('Erdbeer-Sahnetorte', [newTier(26, 7, [rid('Biskuit (Wiener Masse)'), rid('Erdbeer-Sahne-Füllung')])])
  strawberry.portions = 16

  const layers = ['Schoko-Biskuit', 'Mascarpone-Creme', 'Fondant-Eindeckung'].map(rid)
  const wedding = newCake('Hochzeitstorte, 2 Stöcke', [newTier(26, 10, layers), newTier(18, 10, layers)])
  Object.assign(wedding, { portions: 40, laborHours: 8, decoration: 15, packaging: 6, misc: 4, ovenMinutes: 70 })

  return { ingredients, recipes, cakes: [strawberry, wedding] }
}
