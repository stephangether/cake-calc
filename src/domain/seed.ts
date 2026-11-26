import { DEFAULT_SETTINGS, newCake, newIngredient, newRecipe, newTier } from './factories'
import type { AppData, Recipe, Unit } from './types'

/** Richtpreise – sollen durch die eigenen Einkaufspreise ersetzt werden. */
export const DEFAULT_INGREDIENTS: [name: string, packPrice: number, packAmount: number, unit: Unit, pieceWeight?: number][] = [
  ['Mehl', 0.89, 1000, 'g'],
  ['Zucker', 1.29, 1000, 'g'],
  ['Staubzucker', 1.49, 500, 'g'],
  ['Butter', 2.79, 250, 'g'],
  ['Eier', 3.49, 10, 'Stk', 60],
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

const steps = (...lines: string[]) => lines.join('\n')

/** Beispieldaten für den ersten Start. */
export function createSeedData(): AppData {
  const ingredients = DEFAULT_INGREDIENTS.map(([name, packPrice, packAmount, unit, pieceWeight = 0]) =>
    newIngredient({ name, packPrice, packAmount, unit, pieceWeight }),
  )
  const ing = (name: string) => ingredients.find((i) => i.name === name)!.id
  const recipe = (patch: Partial<Recipe> & { name: string }, items: [string, number][]) =>
    newRecipe({ ...patch, items: items.map(([n, amount]) => ({ ingredientId: ing(n), amount })) })

  const recipes = [
    recipe(
      {
        name: 'Biskuit (Wiener Masse)',
        category: 'Boden',
        ovenTemperature: 175,
        bakeMinutes: 35,
        maxBatchMass: 1300,
        note: 'Aufgeschlagene Masse braucht viel Platz: max. ca. 10 Eier pro Rührgang (4,8-l-Schüssel).',
        instructions: steps(
          'Backofen auf 175 °C Ober-/Unterhitze vorheizen, Formboden mit Backpapier auslegen (Rand nicht fetten).',
          'Butter schmelzen und abkühlen lassen.',
          'Eier mit Zucker und Vanillezucker 8–10 Minuten sehr hell und dickschaumig aufschlagen.',
          'Mehl in zwei Portionen darübersieben und vorsichtig unterheben.',
          'Butter zügig unterziehen, sofort in die Form füllen und glatt streichen.',
          'Backen, bis die Stäbchenprobe sauber ist. Ofen in den ersten 20 Minuten nicht öffnen.',
          'Auskühlen lassen, am besten über Nacht ruhen lassen, dann in 3 Böden schneiden.',
        ),
      },
      [['Eier', 6], ['Zucker', 180], ['Mehl', 180], ['Butter', 40], ['Vanillezucker', 8]],
    ),
    recipe(
      {
        name: 'Schoko-Biskuit',
        category: 'Boden',
        ovenTemperature: 175,
        bakeMinutes: 35,
        maxBatchMass: 1300,
        instructions: steps(
          'Backofen auf 175 °C Ober-/Unterhitze vorheizen, Formboden mit Backpapier auslegen.',
          'Mehl, Kakao und Backpulver mischen und sieben.',
          'Eier mit Zucker 8–10 Minuten dickschaumig aufschlagen.',
          'Mehlmischung in zwei Portionen vorsichtig unterheben.',
          'Sofort in die Form füllen und backen – Stäbchenprobe.',
          'Auskühlen lassen und in 3 Böden schneiden.',
        ),
      },
      [['Eier', 6], ['Zucker', 180], ['Mehl', 140], ['Kakao', 40], ['Backpulver', 5]],
    ),
    recipe(
      {
        name: 'Erdbeer-Sahne-Füllung',
        category: 'Füllung',
        instructions: steps(
          'Gelatine in kaltem Wasser 5 Minuten einweichen.',
          'Erdbeeren waschen, putzen, die Hälfte pürieren, den Rest in Scheiben schneiden.',
          'Gelatine ausdrücken, mit 2–3 EL Püree erwärmen und auflösen, dann unter das restliche Püree rühren.',
          'Schlagobers mit Zucker und Vanillezucker steif schlagen.',
          'Sobald das Püree zu gelieren beginnt, das Obers in zwei Portionen unterheben.',
          'Zwischen die Böden streichen, mit Erdbeerscheiben belegen, mindestens 4 Stunden kühlen.',
        ),
      },
      [['Schlagobers', 750], ['Erdbeeren', 500], ['Zucker', 60], ['Gelatine', 10], ['Vanillezucker', 16]],
    ),
    recipe(
      {
        name: 'Mascarpone-Creme',
        category: 'Creme',
        instructions: steps(
          'Alle Zutaten gut gekühlt verwenden.',
          'Mascarpone mit Staubzucker und Vanillezucker glatt rühren (nicht zu lange).',
          'Schlagobers zugeben und auf mittlerer Stufe aufschlagen, bis die Creme standfest ist.',
          'Sofort verwenden oder abgedeckt kühlen.',
        ),
      },
      [['Mascarpone', 500], ['Schlagobers', 400], ['Staubzucker', 100], ['Vanillezucker', 16]],
    ),
    recipe(
      {
        name: 'Schoko-Ganache-Überzug',
        category: 'Überzug',
        scaling: 'surface',
        instructions: steps(
          'Kuvertüre fein hacken.',
          'Schlagobers aufkochen, über die Kuvertüre gießen und 2 Minuten stehen lassen.',
          'Von der Mitte aus glatt rühren, bis eine glänzende Ganache entsteht.',
          'Mindestens 4 Stunden, besser über Nacht, bei Raumtemperatur fest werden lassen.',
          'Torte damit einstreichen und kühlen; für scharfe Kanten zweimal einstreichen.',
        ),
      },
      [['Kuvertüre / Schokolade', 300], ['Schlagobers', 150]],
    ),
    recipe(
      {
        name: 'Fondant-Eindeckung',
        category: 'Überzug',
        scaling: 'surface',
        note: 'Menge inkl. Verschnitt.',
        instructions: steps(
          'Torte vorher mit Ganache oder Buttercreme einstreichen und gut kühlen.',
          'Fondant geschmeidig kneten.',
          'Auf Staubzucker ca. 4 mm dick ausrollen: Durchmesser + 2 × Höhe + 5 cm.',
          'Über das Nudelholz auflegen, von oben nach unten andrücken, Falten am Rand ausstreichen.',
          'Überstand abschneiden und mit Fondantglätter polieren.',
        ),
      },
      [['Fondant', 900]],
    ),
  ]
  const rid = (name: string) => recipes.find((r) => r.name === name)!.id

  const strawberry = newCake('Erdbeer-Sahnetorte', [newTier(26, 7, [rid('Biskuit (Wiener Masse)'), rid('Erdbeer-Sahne-Füllung')])])
  strawberry.portions = 16

  const layers = ['Schoko-Biskuit', 'Mascarpone-Creme', 'Fondant-Eindeckung'].map(rid)
  const wedding = newCake('Hochzeitstorte, 2 Stöcke', [newTier(26, 10, layers), newTier(18, 10, layers)])
  Object.assign(wedding, { portions: 40, laborHours: 8, decoration: 15, packaging: 6, misc: 4, ovenMinutes: 70 })

  return { ingredients, recipes, cakes: [strawberry, wedding], settings: { ...DEFAULT_SETTINGS } }
}
