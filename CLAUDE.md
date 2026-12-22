# CLAUDE.md

Hinweise für die Arbeit an diesem Repository.

## Projekt

Tortenrechner: eine reine Client-App (Vite + React 19 + TypeScript), veröffentlicht auf GitHub Pages unter https://stephangether.github.io/cake-calc/. Kein Backend – alle Daten liegen im `localStorage` des Browsers. Die gesamte Oberfläche und alle Texte sind **Deutsch (Österreich)**: „Schlagobers“, „Topfen“, „Staubzucker“, Zahlen und Preise im Format `de-AT`.

## Befehle

```bash
npm run dev        # Entwicklungsserver
npm run check      # Lint + Typprüfung + Tests – muss vor jedem Commit grün sein
npm test           # nur Tests
npm run build      # Produktions-Build
```

## Architektur

- `src/domain/` enthält die **gesamte Geschäftslogik als reines TypeScript ohne React**. Neue Berechnungen, Regeln und Datenänderungen gehören hierher und bekommen einen Unit-Test daneben (`*.test.ts`).
- `src/domain/actions.ts`: Zustandsänderungen sind Funktionen, die einen *Entwurf* direkt verändern. Komponenten rufen sie über `update(d => action(d, …))` aus `useStore()` auf; der Store klont den Zustand vorher (`structuredClone`).
  - `update(fn, { markDirty: false })` für reine Auswahl- oder Ansichtsänderungen, damit kein „ungesichert“-Hinweis erscheint.
  - Updater können im StrictMode doppelt laufen. Werden darin IDs erzeugt, die die Komponente danach braucht, die ID **vorher** mit `createId()` erzeugen und übergeben (siehe `addIngredient`).
- `src/pages/` und `src/components/` enthalten nur Darstellung und Verdrahtung, keine Rechenlogik.
- Routing über `HashRouter`. Das ist nötig für GitHub Pages, bitte nicht auf `BrowserRouter` umstellen. Die Auswahl steckt in der URL, nicht im Zustand:
  - `#/torte`: Übersicht
  - `#/torte/:id`: Kalkulation, `#/torte/:id/backplan`: Backplan
  - `#/rezepte/:id?`: Grundrezepte (iPad: Liste und Rezept nebeneinander, iPhone: erst die Liste, dann das Rezept)
  - `#/zutaten`, `#/sichern`
- Löschen ohne Rückfrage: `update(fn, { undo: '… gelöscht' })` zeigt „Rückgängig“; jede weitere Änderung verwirft es. `window.confirm` bleibt nur für „Alles ersetzen“ beim Import.
- Häkchen im Backplan liegen getrennt unter `PROGRESS_KEY` (`progress.ts`) und sind nicht Teil der Sicherung.
- Muster für Navigation nach dem Anlegen: die ID mit `createId()` erzeugen, `update((d) => createX(d, id))` aufrufen, dann `navigate(...)`.
- `vite.config.ts` nutzt `base: './'`. Assets aus `public/` daher über `import.meta.env.BASE_URL` referenzieren, nicht mit führendem `/`.

## Datenmodell & Kompatibilität – wichtig

- Gespeicherte Daten und Sicherungsdateien sind Nutzerdaten, die nicht verloren gehen dürfen.
- Bei jeder Änderung an `src/domain/types.ts` muss `src/domain/normalize.ts` alte Daten weiterhin lesen können. Neue Felder bekommen einen Standardwert, umbenannte Felder lesen den alten Schlüssel als Fallback (Muster: `pick(o, 'neuerName', 'alterName')`).
- Bei einer inkompatiblen Formatänderung `STORAGE_KEY` (`storage.ts`) und `BACKUP_VERSION` (`backup.ts`) erhöhen, die alte Version in `LEGACY_KEYS` aufnehmen und einen Migrationstest ergänzen. Alte Schlüssel nie löschen.
- Stöcke haben neben Grundrezepten (`parts`) auch einzelne Zutaten (`items`). Deren Menge wird nicht skaliert. Wer Zutaten-IDs anfasst (Löschen, Zusammenführen), muss beide Stellen berücksichtigen.
- Grundgröße der Rezepte: Standard Ø 26 cm × 7 cm (`DEFAULT_SIZE` in `geometry.ts`). Rezepte werden nach Volumen oder nach sichtbarer Oberfläche (ohne Boden) skaliert.
- Formen (`TierShape`): `round`, `rect` (eckige Torte) und `sheet` (Blechkuchen, Standard 40 × 30 × 2 cm). Beim Blech zählt als Oberfläche nur der Deckel und die Stückzahl wird nach Fläche geschätzt. Sind alle Stöcke Bleche, heißt es in der Oberfläche „Blech“ statt „Stock“ (`tierNames`). Sowohl Stöcke als auch die Grundgröße der Rezepte haben eine Form.
- Stückzutaten (`unit: 'Stk'`, z. B. Eier) werden **immer auf ganze Stück** gerundet (`usedAmount` / `wholePieces` in `pricing.ts`). Das gilt pro Stock bei Kosten und Bedarf und im Backplan zusätzlich pro Rührgang. Nie gebrochene Stückzahlen anzeigen.
- Backplan (`plan.ts`): Rezepte der Kategorie „Boden“ werden pro Stock einzeln geplant, alle anderen für die ganze Torte zusammengefasst. Rührgänge ergeben sich aus der Teigmenge in g (ml ≈ g, Stück × `pieceWeight`) geteilt durch `recipe.maxBatchMass` bzw. `settings.maxBatchMass`.
- `settings` gehören zum Gerät: Beim Zusammenführen einer Sicherung bleiben die eigenen erhalten, „Alles ersetzen“ übernimmt die aus der Datei.

## Tests

- Vitest mit jsdom. Domänentests liegen in `src/domain/*.test.ts`, UI-Tests in `src/App.test.tsx` (Testing Library, über Rollen und Labels abfragen).
- Intl-Ausgaben enthalten je nach ICU-Version Punkt oder geschütztes Leerzeichen als Tausendertrennzeichen. Formatierte Beträge in Tests deshalb normalisieren oder per Regex vergleichen.
- `window.confirm`, Zwischenablage und `URL.createObjectURL` in UI-Tests mit `vi.spyOn` mocken.

## Design

- Farben als CSS-Variablen in `src/styles.css`: Himbeere `--rasp`, Zuckerrosa `--sugar`. Schriften: Young Serif für Überschriften, Figtree für Text. Hell- und Dunkelmodus über `light-dark()`.
- App-Hülle wie eine native iPhone- oder iPad-App (`App.tsx`, `.app` in `styles.css`): Die Kopfleiste (`AppBar`) steht oben fest, die Tabbar (`TabBar`) unten fest, und **nur `.content` scrollt**. `body` ist absichtlich `position: fixed` mit `overflow: hidden` und darf nie scrollen. Neue Bereiche kommen in `src/components/tabs.ts` und als `<Content>`-Route in `App.tsx`.
- Safe Areas (Notch, Home-Indikator) über `env(safe-area-inset-*)` berücksichtigen. Eingabefelder brauchen mindestens 16 px Schriftgröße, sonst zoomt iOS beim Antippen.
- Das Logo liegt in `public/logo.svg`, die vereinfachte Variante für kleine Größen in `public/favicon.svg`. Die PNG-Icons (`apple-touch-icon.png`, `icon-*.png`) sind daraus gerendert und müssen bei Logo-Änderungen neu erzeugt werden.
- Eingabefelder nebeneinander stehen immer auf einer Linie, auch bei umbrechenden Beschriftungen (`.row > div` richtet unten aus). Neue Formulare im Browser darauf prüfen.
- Enter springt in Tabellen in dasselbe Feld der nächsten Zeile (`focusNextRow`).
- Bedienelemente sind mindestens 44 px hoch, und jedes Feld hat ein Label.

## Deployment

Ein Push auf `main` startet `.github/workflows/ci.yml`: Lint, Typen, Tests mit Abdeckung, Build und dann Deployment auf Pages. Nicht manuell nach `gh-pages` pushen.
