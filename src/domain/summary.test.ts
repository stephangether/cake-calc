import { describe, expect, it } from 'vitest'
import { calculateCake } from './pricing'
import { createSeedData } from './seed'
import { cakeSummary } from './summary'

describe('cakeSummary', () => {
  it('enthält Stockwerke, Rezepte, Zutaten und Endpreis', () => {
    const data = createSeedData()
    const cake = data.cakes[1] // Hochzeitstorte, 2 Stöcke
    const text = cakeSummary(cake, data, calculateCake(cake, data)).replace(/\s/g, ' ')
    expect(text).toContain('Kalkulation: Hochzeitstorte, 2 Stöcke (40 Stück)')
    expect(text).toContain('Stock 1: Ø 26 cm, 10 cm hoch')
    expect(text).toContain('Stock 2: Ø 18 cm, 10 cm hoch')
    expect(text).toContain('  Fondant-Eindeckung × ')
    expect(text).toContain('  Fondant: ')
    expect(text).toMatch(/Verkaufspreis: € [\d ]+,\d\d {2}\(€ \d+,\d\d pro Stück\)$/)
    expect(text).not.toContain('USt.')
  })

  it('führt die USt. nur auf, wenn sie anfällt', () => {
    const data = createSeedData()
    const cake = { ...data.cakes[0], vatPercent: 10 }
    expect(cakeSummary(cake, data, calculateCake(cake, data))).toContain('USt. 10 %')
  })
})
