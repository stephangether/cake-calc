import { describe, expect, it } from 'vitest'
import { formatAmount, formatEuro, formatInput, parseNumber } from './format'

/** Intl verwendet je nach Umgebung geschützte Leerzeichen – für Vergleiche vereinheitlichen. */
const plain = (s: string) => s.replace(/\s/g, ' ')

describe('parseNumber', () => {
  it.each([
    ['2,5', 2.5],
    ['2.5', 2.5],
    [' 12 ', 12],
    ['1 000', 1000],
    [7, 7],
    ['', 0],
    ['abc', 0],
    [null, 0],
    [undefined, 0],
    [Number.NaN, 0],
    [Infinity, 0],
  ])('%j → %j', (input, expected) => {
    expect(parseNumber(input)).toBe(expected)
  })
})

describe('formatEuro', () => {
  it('formatiert österreichisch mit Euro-Zeichen', () => {
    // Tausendertrennzeichen hängt von der ICU-Version ab (Punkt oder Leerzeichen)
    expect(plain(formatEuro(1234.5))).toMatch(/^€ 1[ .]234,50$/)
  })
  it('macht aus ungültigen Werten 0', () => {
    expect(plain(formatEuro(Number.NaN))).toBe('€ 0,00')
  })
})

describe('formatAmount', () => {
  it('zeigt Stück mit einer Nachkommastelle', () => {
    expect(formatAmount(4.33, 'Stk')).toBe('4,3 Stk')
  })
  it('rundet große Gramm-Mengen auf ganze Zahlen', () => {
    expect(plain(formatAmount(1769.4, 'g'))).toMatch(/^1[ .]769 g$/)
  })
  it('zeigt kleine Mengen genauer', () => {
    expect(formatAmount(2.45, 'g')).toBe('2,5 g')
  })
})

describe('formatInput', () => {
  it('nutzt Dezimalkomma ohne Tausenderpunkte', () => {
    expect(formatInput(1234.5)).toBe('1234,5')
  })
  it('liest sich verlustfrei zurück', () => {
    expect(parseNumber(formatInput(0.3))).toBe(0.3)
  })
})
