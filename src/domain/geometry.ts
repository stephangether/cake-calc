import { formatNumber } from './format'
import type { Recipe, TierShape } from './types'

export interface Shape {
  shape: TierShape
  diameter: number
  length: number
  width: number
  height: number
}

/** Volumen in cm³ */
export function volume(s: Shape): number {
  if (s.shape === 'rect') return s.length * s.width * s.height
  return Math.PI * (s.diameter / 2) ** 2 * s.height
}

/** Sichtbare Oberfläche (Deckel + Rand, ohne Boden) in cm² – maßgeblich für Überzüge. */
export function surface(s: Shape): number {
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

export const recipeShape = (r: Pick<Recipe, 'diameter' | 'height'>) => roundShape(r.diameter, r.height)

/** Standard-Grundgröße für neue Grundrezepte */
export const DEFAULT_SIZE = { diameter: 26, height: 7 } as const

/** Richtwert: eine 26-cm-Torte mit 7 cm Höhe ergibt 16 Stück. */
export const PIECE_VOLUME = volume(roundShape(DEFAULT_SIZE.diameter, DEFAULT_SIZE.height)) / 16

export function describeShape(s: Shape): string {
  const size =
    s.shape === 'rect'
      ? `${formatNumber(s.length, 1)} × ${formatNumber(s.width, 1)} cm`
      : `Ø ${formatNumber(s.diameter, 1)} cm`
  return `${size}, ${formatNumber(s.height, 1)} cm hoch`
}
