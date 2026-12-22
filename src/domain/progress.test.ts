import { describe, expect, it } from 'vitest'
import { loadProgress, PROGRESS_KEY, saveProgress } from './progress'

describe('Häkchen im Backplan', () => {
  it('werden je Torte gespeichert und geleert', () => {
    saveProgress('a', ['x'])
    saveProgress('b', ['y'])
    saveProgress('a', [])
    expect(loadProgress('a')).toEqual([])
    expect(loadProgress('b')).toEqual(['y'])
  })

  it('verkraftet kaputte Daten', () => {
    localStorage.setItem(PROGRESS_KEY, '{kaputt')
    expect(loadProgress('a')).toEqual([])
  })
})
