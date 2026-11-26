<p align="center">
  <img src="public/logo.svg" alt="" width="96" height="96">
</p>

<h1 align="center">Tortenrechner</h1>

<p align="center">
  Grundrezepte einmal anlegen, Torten mit beliebig vielen Stöcken daraus zusammenstellen –<br>
  Mengen, Einkaufsliste und ein fairer Verkaufspreis rechnen sich automatisch.
</p>

<p align="center"><a href="https://stephangether.github.io/cake-calc/"><b>→ App öffnen</b></a></p>

---

## Funktionen

| Bereich | Was er kann |
|---|---|
| **Torte** | Mehrere Stöcke (rund oder eckig) mit eigener Größe, je Stock beliebig viele Grundrezepte mit Mengenanpassung in %. Zutatenbedarf als Einkaufsliste (inkl. Packungsanzahl), Stückzahl-Vorschlag, Preisschild mit Kostenaufteilung und maßstabsgetreuer Skizze, Kalkulation zum Kopieren. |
| **Grundrezepte** | Rezepte für eine Grundgröße (Standard: Ø 26 cm × 7 cm). Kategorie, Notizen und Umrechnungsart: **Volumen** für Teige, Cremes und Füllungen, **Oberfläche** für Überzüge wie Fondant oder Ganache. |
| **Zutaten** | Zentrale Preisliste (Packungspreis + Packungsgröße, g / ml / Stk). Preisänderungen wirken sofort auf alle Rezepte und Torten. |
| **Sichern** | Export aller Daten als JSON-Datei, Import als *Zusammenführen* oder *Alles ersetzen*. Ein Punkt am Tab zeigt ungesicherte Änderungen an. |

Die Daten liegen ausschließlich im Browser (`localStorage`) – es gibt keinen Server. Für einen Gerätewechsel die Sicherung exportieren und auf dem neuen Gerät mit „Alles ersetzen“ importieren. Die Oberfläche ist wie eine native iPhone-/iPad-App aufgebaut (feste Kopfleiste und Tabbar, nur der Inhalt scrollt) und lässt sich über „Zum Home-Bildschirm“ installieren.

### So wird gerechnet

- **Umrechnung eines Grundrezepts auf einen Stock**
  `Faktor = Größe(Stock) / Größe(Grundgröße) × Menge % / 100`
  mit *Größe* = Volumen (π r² h bzw. l × b × h) oder sichtbare Oberfläche (Deckel + Rand, ohne Boden).
- **Zutatenkosten** = Packungspreis ÷ Packungsmenge × benötigte Menge
- **Strom** = Backzeit (h) × Ofenleistung (kW) × Strompreis
- **Selbstkosten** = Zutaten + Strom + Verpackung + Deko + Sonstiges + Arbeitszeit × Stundensatz
- **Verkaufspreis** = Selbstkosten × (1 + Aufschlag) × (1 + USt.), optional auf 50 Cent aufgerundet
- **Stückzahl-Richtwert**: Volumen der Torte ÷ (Volumen einer 26 × 7 cm Torte / 16)

## Entwicklung

Voraussetzung: Node.js ≥ 22.12 (siehe `.nvmrc`).

```bash
npm install
npm run dev          # Entwicklungsserver auf http://localhost:5173
npm test             # Unit- und Komponententests (Vitest)
npm run test:watch   # Tests im Watch-Modus
npm run coverage     # Tests mit Abdeckungsbericht (coverage/)
npm run check        # Lint + Typprüfung + Tests – vor jedem Commit
npm run build        # Produktions-Build nach dist/
npm run preview      # Build lokal ansehen
```

### Technik

- [Vite](https://vite.dev) + [React](https://react.dev) + TypeScript
- [React Router](https://reactrouter.com) (`HashRouter`, damit Unterseiten auf GitHub Pages ohne Server-Konfiguration funktionieren)
- [Vitest](https://vitest.dev) + [Testing Library](https://testing-library.com) für Tests, [oxlint](https://oxc.rs) für Linting
- Keine UI-Bibliothek – eigenes, schlankes CSS mit Hell-/Dunkelmodus

### Projektstruktur

```
src/
├── domain/            Reine Logik ohne React – vollständig unit-getestet
│   ├── types.ts       Datenmodell (Zutat, Grundrezept, Stock, Torte, AppState)
│   ├── geometry.ts    Volumen, Oberfläche, Stückzahl-Richtwert
│   ├── pricing.ts     Umrechnung, Kostenberechnung, Zutatenbedarf
│   ├── actions.ts     Zustandsänderungen (Torte/Stock/Rezept/Zutat anlegen, löschen …)
│   ├── normalize.ts   Datenprüfung + Migration älterer Formate (v1, v2)
│   ├── backup.ts      Export, Import, Zusammenführen
│   ├── storage.ts     Laden/Speichern im localStorage
│   ├── summary.ts     Kalkulation als Text
│   ├── seed.ts        Beispieldaten für den ersten Start
│   └── format.ts      Zahlen- und Währungsformatierung (de-AT)
├── state/             React-Store (Context) mit Persistenz
├── components/        UI-Bausteine (AppBar, TabBar, PriceTag, NumberInput …)
├── pages/             Die vier Tabs
└── App.tsx            Layout und Routen
```

## Deployment

Jeder Push auf `main` läuft durch GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)): Lint → Typprüfung → Tests → Build → Veröffentlichung auf GitHub Pages. Pull Requests werden nur geprüft, nicht veröffentlicht. Schlägt ein Schritt fehl, bleibt die bisherige Version online.

## Datenformat & Kompatibilität

Gespeichert wird unter dem Schlüssel `tortenrechner-v3`. Daten früherer Versionen (`tortenrechner-v2`, `tortenrechner-v1`) werden beim ersten Start automatisch übernommen, aber nicht gelöscht. Sicherungsdateien aller Versionen können importiert werden.
