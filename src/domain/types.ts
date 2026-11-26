export const UNITS = ['g', 'ml', 'Stk'] as const
export type Unit = (typeof UNITS)[number]

export const CATEGORIES = ['Boden', 'Füllung', 'Creme', 'Überzug', 'Deko', 'Sonstiges'] as const
export type Category = (typeof CATEGORIES)[number]

/** Wie ein Grundrezept auf eine andere Größe umgerechnet wird. */
export type Scaling = 'volume' | 'surface'

export type TierShape = 'round' | 'rect'

export interface Ingredient {
  id: string
  name: string
  /** Preis einer Packung in Euro */
  packPrice: number
  /** Inhalt einer Packung in `unit` */
  packAmount: number
  unit: Unit
}

export interface RecipeItem {
  ingredientId: string
  amount: number
}

export interface Recipe {
  id: string
  name: string
  category: Category
  /** Grundgröße: Durchmesser in cm (rund) */
  diameter: number
  /** Grundgröße: Höhe in cm */
  height: number
  scaling: Scaling
  note: string
  items: RecipeItem[]
}

export interface TierPart {
  recipeId: string
  /** Mengenanpassung in Prozent, 100 = unverändert */
  percent: number
}

export interface Tier {
  id: string
  shape: TierShape
  diameter: number
  length: number
  width: number
  height: number
  parts: TierPart[]
}

export interface Cake {
  id: string
  name: string
  portions: number
  tiers: Tier[]
  ovenMinutes: number
  ovenKw: number
  kwhPrice: number
  packaging: number
  decoration: number
  misc: number
  laborHours: number
  hourlyRate: number
  marginPercent: number
  vatPercent: number
  roundToHalf: boolean
}

export type CakeNumberField = {
  [K in keyof Cake]: Cake[K] extends number ? K : never
}[keyof Cake]

export interface AppData {
  ingredients: Ingredient[]
  recipes: Recipe[]
  cakes: Cake[]
}

export interface AppState extends AppData {
  currentCakeId: string
  currentRecipeId: string | null
  /** ISO-Zeitpunkt der letzten exportierten Sicherung */
  lastExport: string | null
  /** Änderungen seit der letzten Sicherung */
  dirty: boolean
}
