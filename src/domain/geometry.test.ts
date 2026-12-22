import { describe, expect, it } from 'vitest'
import { changeShape, describeShape, PIECE_VOLUME, roundShape, surface, type Shape, volume, tierNames, suggestPortions } from './geometry'

const rect = (length: number, width: number, height: number): Shape => ({ shape: 'rect', diameter: 0, length, width, height })

describe('volume', () => {
  it('berechnet das Volumen einer runden Torte (π r² h)', () => {
    expect(volume(roundShape(26, 7))).toBeCloseTo(Math.PI * 13 ** 2 * 7, 6)
    expect(volume(roundShape(26, 7))).toBeCloseTo(3716.5, 1)
  })

  it('berechnet das Volumen einer eckigen Torte (l × b × h)', () => {
    expect(volume(rect(30, 20, 5))).toBe(3000)
  })

  it('ist 0 bei fehlenden Maßen', () => {
    expect(volume(roundShape(0, 7))).toBe(0)
    expect(volume(rect(30, 0, 5))).toBe(0)
  })

  it('wächst quadratisch mit dem Durchmesser', () => {
    expect(volume(roundShape(52, 7)) / volume(roundShape(26, 7))).toBeCloseTo(4)
  })
})

describe('surface', () => {
  it('zählt Deckel und Rand einer runden Torte, nicht den Boden', () => {
    const expected = Math.PI * 13 ** 2 + Math.PI * 26 * 7
    expect(surface(roundShape(26, 7))).toBeCloseTo(expected, 6)
  })

  it('zählt Deckel und vier Seiten einer eckigen Torte', () => {
    expect(surface(rect(30, 20, 5))).toBe(30 * 20 + 2 * (30 + 20) * 5)
  })
})

describe('PIECE_VOLUME', () => {
  it('entspricht 1/16 einer 26-cm-Torte mit 7 cm Höhe', () => {
    expect(PIECE_VOLUME * 16).toBeCloseTo(volume(roundShape(26, 7)))
  })
})

describe('describeShape', () => {
  it('beschreibt runde und eckige Stöcke', () => {
    expect(describeShape(roundShape(26, 7))).toBe('Ø 26 cm, 7 cm hoch')
    expect(describeShape(rect(30, 20, 5.5))).toBe('30 × 20 cm, 5,5 cm hoch')
  })
})

describe('Blech', () => {
  const sheet = { shape: 'sheet', diameter: 26, length: 40, width: 30, height: 2 } as const

  it('hat als sichtbare Oberfläche nur den Deckel', () => {
    expect(volume(sheet)).toBe(2400)
    expect(surface(sheet)).toBe(1200)
    expect(describeShape(sheet)).toBe('Blech 40 × 30 cm, 2 cm hoch')
  })

  it('belegt beim Formwechsel die Blechmaße vor, behält aber eigene Maße', () => {
    const fresh = roundShape(26, 7)
    changeShape(fresh, 'sheet')
    expect(fresh).toMatchObject({ length: 40, width: 30, height: 2 })
    const own = { ...roundShape(26, 7), length: 20, width: 20 }
    changeShape(own, 'sheet')
    expect(own).toMatchObject({ length: 20, width: 20, height: 7 })
  })
})

describe('Bezeichnungen und Stückzahl', () => {
  const tier = { shape: 'round', diameter: 26, length: 26, width: 26, height: 7 } as const
  const tray = { shape: 'sheet', diameter: 26, length: 40, width: 30, height: 2 } as const
  const cake = (...shapes: (typeof tier | typeof tray)[]) => ({ tiers: shapes.map((s, i) => ({ ...s, id: String(i), parts: [], items: [] })) })

  it('nennt Stöcke bei Blechkuchen „Blech“', () => {
    expect(tierNames(cake(tier, tier, tier), [0, 2])).toBe('Stock 1 + 3')
    expect(tierNames(cake(tray), [0])).toBe('Blech')
    expect(tierNames(cake(tray, tray), [1])).toBe('Blech 2')
  })

  it('schätzt Torten nach Volumen und Bleche nach Fläche', () => {
    expect(suggestPortions([tier])).toBe(16)
    expect(suggestPortions([tray])).toBe(24)
  })
})
