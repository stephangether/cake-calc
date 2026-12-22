export const UNITS = ['g', 'ml', 'Stk'] as const
export type Unit = (typeof UNITS)[number]

export const CATEGORIES = ['Boden', 'Füllung', 'Creme', 'Überzug', 'Deko', 'Sonstiges'] as const
export type Category = (typeof CATEGORIES)[number]

/** Wie ein Grundrezept auf eine andere Größe umgerechnet wird. */
export type Scaling = 'volume' | 'surface'

/** `rect` = eckige Torte (Rand sichtbar), `sheet` = Blechkuchen (Rand bleibt im Blech) */
export type TierShape = 'round' | 'rect' | 'sheet'

export interface Ingredient {
  id: string
  name: string
  /** Preis einer Packung in Euro */
  packPrice: number
  /** Inhalt einer Packung in `unit` */
  packAmount: number
  unit: Unit
  /** Gewicht eines Stücks in g (nur für Einheit „Stk“) – für die Teigmenge im Backplan */
  pieceWeight: number
}

export interface RecipeItem {
  ingredientId: string
  amount: number
}

export interface Recipe {
  id: string
  name: string
  category: Category
  /** Form der Grundgröße */
  shape: TierShape
  /** Grundgröße: Durchmesser in cm (rund) */
  diameter: number
  /** Grundgröße: Länge in cm (eckig, Blech) */
  length: number
  /** Grundgröße: Breite in cm (eckig, Blech) */
  width: number
  /** Grundgröße: Höhe in cm */
  height: number
  scaling: Scaling
  note: string
  /** Zubereitung, ein Schritt pro Zeile */
  instructions: string
  /** Ofentemperatur in °C, 0 = wird nicht gebacken */
  ovenTemperature: number
  /** Backzeit in Minuten bei Grundgröße */
  bakeMinutes: number
  /** Max. Teig/Masse pro Rührgang in g, 0 = Einstellung aus `Settings` */
  maxBatchMass: number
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
  /** Einzelne Zutaten ohne Grundrezept (z. B. Schlagobers) – Menge genau wie eingegeben, ohne Umrechnung */
  items: RecipeItem[]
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

export interface Settings {
  /** Fassungsvermögen der Rührschüssel: max. Teig/Masse pro Rührgang in g */
  maxBatchMass: number
}

export interface AppData {
  ingredients: Ingredient[]
  recipes: Recipe[]
  cakes: Cake[]
  settings: Settings
}

export interface AppState extends AppData {
  /** ISO-Zeitpunkt der letzten exportierten Sicherung */
  lastExport: string | null
  /** Änderungen seit der letzten Sicherung */
  dirty: boolean
}
