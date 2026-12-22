import { describe, expect, it } from 'vitest'
import { BackupError, backupFileName, createBackup, describeCounts, mergeData, parseBackup } from './backup'
import { createId } from './factories'
import { createSeedData } from './seed'
import type { AppData } from './types'

/** Kopie mit neuen IDs – wie die Beispieldaten auf einem anderen Gerät */
function withNewIds(d: AppData): AppData {
  const c: AppData = structuredClone(d)
  const ing = new Map(c.ingredients.map((i) => [i.id, (i.id = createId())]))
  const rec = new Map(c.recipes.map((r) => [r.id, (r.id = createId())]))
  for (const r of c.recipes) for (const it of r.items) it.ingredientId = ing.get(it.ingredientId)!
  for (const k of c.cakes) {
    k.id = createId()
    for (const t of k.tiers) {
      t.id = createId()
      for (const p of t.parts) p.recipeId = rec.get(p.recipeId)!
    }
  }
  return c
}

describe('createBackup / parseBackup', () => {
  it('übersteht einen Export-Import-Durchlauf verlustfrei', () => {
    const data = createSeedData()
    const backup = createBackup(data, new Date('2026-11-26T12:00:00Z'))
    expect(backup).toMatchObject({ app: 'tortenrechner', version: 3, exportedAt: '2026-11-26T12:00:00.000Z' })
    expect(parseBackup(JSON.stringify(backup))).toEqual(data)
  })

  it('liest auch Sicherungen der Vorversion (v2)', () => {
    const v2 = { app: 'tortenrechner', v: 2, ingredients: [{ id: 'a', n: 'Mehl', p: 1, a: 1000, e: 'g' }], recipes: [], cakes: [] }
    expect(parseBackup(JSON.stringify(v2)).ingredients[0]).toMatchObject({ name: 'Mehl', packPrice: 1 })
  })

  it('meldet kaputte Dateien verständlich', () => {
    expect(() => parseBackup('{kaputt')).toThrow(new BackupError('Die Datei ist keine gültige JSON-Datei.'))
    expect(() => parseBackup('{"foo":1}')).toThrow(new BackupError('Das ist keine Tortenrechner-Sicherung.'))
  })

  it('benennt die Datei nach Datum', () => {
    expect(backupFileName(new Date('2026-03-04T08:00:00Z'))).toBe('tortenrechner-sicherung-2026-03-04.json')
  })
})

describe('mergeData', () => {
  it('ändert nichts, wenn dieselbe Sicherung erneut importiert wird', () => {
    const data = createSeedData()
    expect(mergeData(data, structuredClone(data))).toEqual(data)
  })

  it('verdoppelt inhaltsgleiche Einträge mit anderen IDs nicht', () => {
    const data = createSeedData()
    const merged = mergeData(data, withNewIds(data))
    expect(describeCounts(merged)).toBe(describeCounts(data))
  })

  it('aktualisiert Einträge mit gleicher ID', () => {
    const data = createSeedData()
    const incoming = structuredClone(data)
    incoming.ingredients[0].packPrice = 99
    incoming.cakes[0].name = 'Umbenannt'
    const merged = mergeData(data, incoming)
    expect(merged.ingredients[0].packPrice).toBe(99)
    expect(merged.cakes[0].name).toBe('Umbenannt')
    expect(merged.cakes).toHaveLength(data.cakes.length)
  })

  it('legt Zutaten gleichen Namens zusammen und verknüpft importierte Rezepte richtig', () => {
    const data = createSeedData()
    const incoming = withNewIds(data)
    incoming.recipes[0].name = 'Neues Rezept' // unterscheidet sich → wird übernommen
    incoming.ingredients[0].packPrice = 123 // gleiche Zutat (Name+Einheit), neue ID → bestehender Preis bleibt
    const merged = mergeData(data, incoming)

    expect(merged.ingredients).toHaveLength(data.ingredients.length)
    expect(merged.ingredients[0].packPrice).toBe(data.ingredients[0].packPrice)
    const added = merged.recipes.find((r) => r.name === 'Neues Rezept')!
    const ids = new Set(merged.ingredients.map((i) => i.id))
    expect(added.items.every((it) => ids.has(it.ingredientId))).toBe(true)
  })

  it('verknüpft importierte Torten mit den bereits vorhandenen Rezepten', () => {
    const data = createSeedData()
    const incoming = withNewIds(data)
    incoming.cakes[0].name = 'Andere Torte'
    const merged = mergeData(data, incoming)
    const added = merged.cakes.find((c) => c.name === 'Andere Torte')!
    const recipeIds = new Set(merged.recipes.map((r) => r.id))
    expect(added.tiers.flatMap((t) => t.parts).every((p) => recipeIds.has(p.recipeId))).toBe(true)
    expect(merged.recipes).toHaveLength(data.recipes.length)
  })

  it('verändert die Eingaben nicht', () => {
    const data = createSeedData()
    const incoming = withNewIds(data)
    const before = JSON.stringify([data, incoming])
    mergeData(data, incoming)
    expect(JSON.stringify([data, incoming])).toBe(before)
  })
})

describe('Zutaten direkt im Stock beim Zusammenführen', () => {
  it('zeigen auf die bereits vorhandene Zutat', () => {
    const current = createSeedData()
    const incoming = createSeedData() // gleiche Namen, andere IDs
    const flour = incoming.ingredients.find((i) => i.name === 'Mehl')!
    incoming.cakes = [incoming.cakes[0]]
    incoming.cakes[0].tiers[0].items = [{ ingredientId: flour.id, amount: 10 }]
    const merged = mergeData(current, incoming)
    const id = current.ingredients.find((i) => i.name === 'Mehl')!.id
    expect(merged.cakes.at(-1)!.tiers[0].items).toEqual([{ ingredientId: id, amount: 10 }])
  })
})
