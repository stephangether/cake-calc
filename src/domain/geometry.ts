import { formatNumber } from './format'
import type { Cake, Recipe, TierShape } from './types'

export interface Shape {
  shape: TierShape
  diameter: number
  length: number
  width: number
  height: number
}

/** Volumen in cm³ */
export function volume(s: Shape): number {
  if (s.shape !== 'round') return s.length * s.width * s.height
  return Math.PI * (s.diameter / 2) ** 2 * s.height
}

/** Sichtbare Oberfläche (Deckel + Rand, ohne Boden; beim Blech nur der Deckel) in cm² – maßgeblich für Überzüge. */
export function surface(s: Shape): number {
  if (s.shape === 'sheet') return s.length * s.width
  if (s.shape === 'rect') return s.length * s.width + 2 * (s.length + s.width) * s.height
  return Math.PI * (s.diameter / 2) ** 2 + Math.PI * s.diameter * s.height
}

export const roundShape = (diameter: number, height: number): Shape => ({
  shape: 'round',
  diameter,
  length: diameter,
  width: diameter,
  height,
})

export const recipeShape = ({ shape, diameter, length, width, height }: Pick<Recipe, keyof Shape>): Shape => ({
  shape,
  diameter,
  length,
  width,
  height,
})

/** Standard-Grundgröße für neue Grundrezepte */
export const DEFAULT_SIZE = { diameter: 26, height: 7 } as const

/** Übliches Backblech */
export const SHEET_SIZE = { length: 40, width: 30, height: 2 } as const

/**
 * Wechselt die Form. Wurden Länge und Breite noch nie eingegeben (= Durchmesser),
 * werden sinnvolle Werte vorbelegt.
 */
export function changeShape(s: Shape, shape: TierShape) {
  const untouched = !(s.length > 0 && s.width > 0) || (s.length === s.diameter && s.width === s.diameter)
  if (shape === 'sheet' && s.shape !== 'sheet' && untouched) Object.assign(s, SHEET_SIZE)
  if (shape === 'rect' && s.shape === 'round') {
    s.length ||= s.diameter
    s.width ||= s.diameter
  }
  s.shape = shape
}

/** Richtwert: eine 26-cm-Torte mit 7 cm Höhe ergibt 16 Stück. */
export const PIECE_VOLUME = volume(roundShape(DEFAULT_SIZE.diameter, DEFAULT_SIZE.height)) / 16

/** Richtwert Blechkuchen: ein Stück von ca. 5 × 10 cm */
const SHEET_PIECE_AREA = 50

/** Vorgeschlagene Stückzahl – Torten nach Volumen, Bleche nach Fläche. */
export function suggestPortions(shapes: Shape[]): number {
  const pieces = shapes.reduce((sum, s) => sum + (s.shape === 'sheet' ? (s.length * s.width) / SHEET_PIECE_AREA : volume(s) / PIECE_VOLUME), 0)
  return Math.max(1, Math.round(pieces))
}

export const isSheetCake = (cake: Pick<Cake, 'tiers'>) => cake.tiers.length > 0 && cake.tiers.every((t) => t.shape === 'sheet')

/** „Stock 1“, „Stock 1 + 2“ – beim Blechkuchen „Blech“ bzw. „Blech 1 + 2“. */
export function tierNames(cake: Pick<Cake, 'tiers'>, indexes: number[]): string {
  const sheet = isSheetCake(cake)
  if (sheet && cake.tiers.length === 1) return 'Blech'
  return `${sheet ? 'Blech' : 'Stock'} ${indexes.map((i) => i + 1).join(' + ')}`
}

/** Kurzform ohne Höhe: „Ø 26 cm“, „40 × 30 cm“, „Blech 40 × 30 cm“ */
export function describeBase(s: Shape): string {
  if (s.shape === 'round') return `Ø ${formatNumber(s.diameter, 1)} cm`
  const size = `${formatNumber(s.length, 1)} × ${formatNumber(s.width, 1)} cm`
  return s.shape === 'sheet' ? `Blech ${size}` : size
}

export const describeShape = (s: Shape) => `${describeBase(s)}, ${formatNumber(s.height, 1)} cm hoch`
