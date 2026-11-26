import { useRef, useState } from 'react'
import { mergeIntoState, replaceData } from '../domain/actions'
import { BackupError, backupFileName, createBackup, describeCounts, parseBackup } from '../domain/backup'
import { formatDateTime } from '../domain/format'
import { useStore } from '../state/useStore'

type ImportMode = 'merge' | 'replace'

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export function BackupPage() {
  const { state, update } = useStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const [mode, setMode] = useState<ImportMode>('merge')
  const [message, setMessage] = useState('')

  const exportBackup = () => {
    const now = new Date()
    download(backupFileName(now), JSON.stringify(createBackup(state, now), null, 2))
    update((d) => { d.lastExport = now.toISOString(); d.dirty = false }, { markDirty: false })
  }

  const importBackup = async () => {
    const file = fileRef.current?.files?.[0]
    if (!file) return setMessage('Bitte zuerst eine Sicherungsdatei auswählen.')
    try {
      const data = parseBackup(await file.text())
      if (mode === 'replace') {
        if (!window.confirm(`Alle aktuellen Daten (${describeCounts(state)}) werden ersetzt durch: ${describeCounts(data)}.\n\nFortfahren?`)) return
        update((d) => { replaceData(d, data); d.dirty = false }, { markDirty: false })
        setMessage(`Ersetzt durch die Sicherung: ${describeCounts(data)}.`)
      } else {
        update((d) => mergeIntoState(d, data))
        setMessage(`Zusammengeführt: ${describeCounts(data)} aus der Datei.`)
      }
      if (fileRef.current) fileRef.current.value = ''
    } catch (e) {
      setMessage(e instanceof BackupError ? e.message : 'Die Datei konnte nicht gelesen werden.')
    }
  }

  const stats: [string, number][] = [['Zutaten', state.ingredients.length], ['Grundrezepte', state.recipes.length], ['Torten', state.cakes.length]]

  return (
    <main className="page">
      <div className="col">
        <section className="card">
          <h2>Deine Daten</h2>
          <div className="stats">
            {stats.map(([label, n]) => <div key={label}><b>{n}</b>{label}</div>)}
          </div>
        </section>

        <section className="card">
          <h2>Sicherung exportieren</h2>
          <p className="hint">
            Lädt alle Zutaten, Grundrezepte und Torten als Datei (.json) herunter. Die Daten liegen sonst nur in diesem
            Browser – beim Löschen der Browserdaten wären sie weg.
          </p>
          <p className="flat spaced-b" data-testid="last-export">
            {state.lastExport ? (
              <>Letzte Sicherung: <b>{formatDateTime(state.lastExport)}</b>{state.dirty ? ' – seitdem gab es Änderungen.' : ' – alles gesichert.'}</>
            ) : <b>Noch keine Sicherung erstellt.</b>}
          </p>
          <button className="pri" type="button" onClick={exportBackup}>Sicherung herunterladen</button>
        </section>

        <section className="card">
          <h2>Sicherung importieren</h2>
          <p className="hint">Eine zuvor exportierte Datei wieder einlesen – z. B. auf einem anderen Gerät.</p>
          <label htmlFor="import-file">Datei auswählen</label>
          <input id="import-file" ref={fileRef} type="file" accept=".json,application/json" />
          <fieldset className="plain">
            <legend className="sr-only">Importart</legend>
            <label className="radio">
              <input type="radio" name="imode" checked={mode === 'merge'} onChange={() => setMode('merge')} />
              <span>Zusammenführen<small>Neue Einträge kommen dazu, Einträge aus derselben Sicherung werden aktualisiert.</small></span>
            </label>
            <label className="radio">
              <input type="radio" name="imode" checked={mode === 'replace'} onChange={() => setMode('replace')} />
              <span>Alles ersetzen<small>Die aktuellen Daten werden vollständig durch die Datei ersetzt.</small></span>
            </label>
          </fieldset>
          <div className="btns"><button className="pri" type="button" onClick={importBackup}>Importieren</button></div>
          <p className="hint spaced" role="status">{message}</p>
        </section>
      </div>
    </main>
  )
}
