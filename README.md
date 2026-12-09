# Feedbackbogen-Generator

Der Feedbackbogen-Generator ist ein webbasiertes Open-Source-Werkzeug zur Erstellung strukturierter Feedback- und Bewertungsbögen für Unterricht, Fortbildungen, Workshops und weitere Lernkontexte.

Die Anwendung läuft vollständig im Browser. Es gibt kein Backend, keine Anmeldung und keine serverseitige Speicherung eingegebener Inhalte.

- Clientseitig: Keine Server-Persistenz. Konfiguration wird lokal im Browser gespeichert (`localStorage`) und als JSON importiert/exportiert.
- Konfiguration via JSON: `content/<sprache>/categories.json` liefert allgemeine Bewertungskriterien, `content/<sprache>/scales.json` die Bewertungsskalen und `content/<sprache>/product-formats.json` die Kriterien der Produktebene. Beim Laden wird validiert; bei Fehlern erfolgt ein Fallback.
- UI: Das Blatt ist die zentrale Arbeitsfläche. Ein Knopf am Ende der Blöcke öffnet die Wahl zwischen Bewertungsbereich und Produkt. Die Bereichsauswahl zeigt Bereiche, Kriterien und Einstellungen nebeneinander; die Produktauswahl zeigt Gruppen, Formate und Kriterien mit Einstellungen nebeneinander. Mobil stehen die Spalten untereinander. „Hinzufügen“ speichert eine Auswahl und lässt den Dialog für weitere Bereiche oder Formate offen; „Fertig“ speichert und schließt ihn. Dialoge bearbeiten vorhandene Blöcke und Dokumentfelder. „Projekt“ im Kopf bündelt Dateiaktionen; dort steht auch der lokale Speicherstatus. Die Bogenart bleibt im Kopf, mobil darunter. Eine untere Leiste bündelt Vorschau, Undo/Redo und Export. Die A4-Vorschau bleibt für Druck und Export maßgeblich.
- Skalenmodell: Skalen werden pro Kategorie vergeben; alle Kriterien einer Kategorie verwenden diese Skala.
- Exporte lokal im Browser: PDF/Druck, ausfüllbares PDF, DOCX (`docx`), XLSX (`write-excel-file`), ODT (via ZIP+XML).
- Barrierefreiheit: Tastaturbedienung, sichtbarer Fokus-Ring, `aria-live`-Status, Alt+S (Config herunterladen), Alt+E (Export-Menü öffnen), Strg/Cmd+Z (Undo), Strg/Cmd+Shift+Z (Redo), respektiert `prefers-reduced-motion`.
- Build: Vite + React + TypeScript, ES Modules. App-Assets lokal gebundled; Cloudflare Web Analytics ist für fbg.haak3.de deaktiviert.

Website: [https://fbg.haak3.de](https://fbg.haak3.de)

## Aktueller Entwicklungsstand

Der Editor startet mit dem Blatt. „+ Block hinzufügen“ führt zur Wahl eines Bewertungsbereichs oder Produkts und anschließend zu Kriterien und Einstellungen. Vorhandene Blöcke und Kriterien lassen sich direkt am Blatt bearbeiten und umordnen; eine dauerhafte Seitenleiste gibt es nicht. Unter „Beispiel öffnen“ lässt sich ein Präsentationsbogen laden. Bereits begonnene Arbeit wird erst nach Bestätigung ersetzt. Die feste Skala „Notenpunkte (0–15)“ ist pro Kategorie und als Standard verfügbar. Die Navigation bietet acht Inhaltsseiten in Deutsch, Englisch, Französisch, Spanisch und Niederländisch.

## Release 2.2

Version 2.2 stellt das Blatt als zentrale Arbeitsfläche bereit. Bereiche und Produktformate werden direkt dort ergänzt, bearbeitet und umgeordnet. Die wichtigsten Neuerungen seit 2.1:

- Ein gemeinsamer Einfügeknopf für Bewertungsbereiche und Produktformate; Auswahl mit Kriterien, Skala und Gewichtung im Dialog
- Direktes Bearbeiten von Titel, Kopfdaten, Fußzeile, Blöcken und Kriterien am Blatt; Verschieben innerhalb und zwischen Blöcken per Ziehen oder Tastatur
- Projektmenü mit Öffnen, Config-Download und bestätigtem Zurücksetzen sowie sichtbarer Status der lokalen Speicherung
- Leiste unter dem Blatt für Undo/Redo, Bearbeiten/Vorschau und die fünf Exportwege; mobil ab 320 px bedienbar
- Fünfsprachige Inhaltsseiten mit ausgearbeiteten Beispielen und direktem Einstieg in einen editierbaren Bogen
- Direkt lesbare HTML-Seiten mit Canonical, Sprachverweisen und Sitemap; übersetzte Rechtstexte kennzeichnen die KI-Übersetzung und verlinken auf das deutsche Original
- Korrekturen für Datenverlust bei erneuter Bereichsauswahl und Produktentfernung, Dialogfokus, Tastaturmenüs und Verschieben zwischen Blöcken

Die Eingaben bleiben im Browser. Das JSON-Config-Format bleibt Version 5. Vollständige Änderungen stehen im [Changelog](CHANGELOG.md).

## Release 2.1

Release 2.1 ergänzt den Generator um einen dokumentierten Workflow für KI-erzeugte Config-Dateien und bündelt die Stabilitätskorrekturen seit 2.0. Die wichtigsten Release-Funktionen:

- Mehrsprachige Oberfläche und Inhaltsdaten für Deutsch, Englisch, Französisch, Spanisch und Niederländisch
- 8 allgemeine Bewertungskategorien mit 40 Kriterien
- 6 Produktformat-Gruppen mit 33 Formaten und 211 produktspezifischen Kriterien
- 7 Skalentypen: verbale Skala, Punkte, Emoji-Skalen, Ampel, Prozent und Ja/Nein
- Kategorien umbenennen, eigene Kategorien ergänzen und eigene Kriterien einzeln oder gesammelt hinzufügen
- Kategoriegewichtungen mit Auswertungsübersicht in Vorschau und Exporten
- Frei konfigurierbare Kopffelder, Dokumenttitel und Fußzeilenfelder
- Papiernahe A4-Vorschau mit Skalenmodus und Checklistenmodus
- Export als PDF/Druckansicht, ausfüllbares PDF, DOCX, XLSX und ODT
- Versionierter JSON-Import und -Export mit Migrationen und Import-Schutzgrenzen
- Striktes Config-Format Version 5 mit öffentlichem JSON Schema, Beispielen und verständlichen Importdiagnosen
- Repository-Skill mit Tutorial zur Erstellung und Weiterbearbeitung von Config-Dateien
- Autospeicherung im Browser, Undo/Redo, explizites Zurücksetzen und wiederherstellbare Konfiguration
- Responsives Layout mit mobiler Bearbeiten-/Vorschau-/Export-Navigation ab 320 px
- Tastaturbedienung, sichtbarer Fokus, Screenreader-Statusmeldungen und reduzierte Bewegung
- Statisches Cloudflare-Deployment mit Security-Headern, PWA-Dateien und Live-Deploy-Verifikation

Ein Release ist erst freigabefähig, wenn lokal `npm run verify`, `npm audit --audit-level=low`, `npm run test:e2e` und nach Deployment `npm run verify:live` erfolgreich laufen.

## Wofür ist das Tool gedacht?

Der Feedbackbogen-Generator unterstützt dabei, Feedbackbögen systematisch aufzubauen und Bewertungskriterien transparent zu machen. Er richtet sich insbesondere an Lehrkräfte, Fortbildende, Schulentwicklungs- und Beratungsteams sowie weitere Personen, die Feedback- und Bewertungsprozesse nachvollziehbarer gestalten wollen.

Im Mittelpunkt steht nicht nur die abschließende Bewertung, sondern Feedback als Teil von Lern-, Reflexions- und Entwicklungsprozessen.

## Funktionen

- Auswahl vorstrukturierter Feedback- und Bewertungskriterien in fünf Sprachen
- Ergänzung eigener Kriterien und eigener Kategorien
- Reihenfolge von Kopffeldern, Kategorien und Kriterien per Drag-and-drop oder Pfeiltasten; Kriterien wechseln an Blockgrenzen mit Pfeil hoch/runter auch in den Nachbarblock
- Undo, Redo und explizites Zurücksetzen trotz Autospeicherung
- Auswahl produktspezifischer Kriterien für unterschiedliche Prüfungs- und Arbeitsformate
- Konfigurierbare Skalen pro Kategorie und Standard-Skala für neue Kategorien
- Gewichtungen pro Kategorie mit Auswertungsübersicht im Bogen und in den Exporten
- Vorschau als Feedbackbogen oder Checkliste
- Frei anpassbare Kopffelder und konfigurierbare Fußzeile
- Import und Export der Konfiguration als JSON
- Export als PDF/Druckansicht, ausfüllbares PDF, DOCX, XLSX und ODT

Die Seite unter `/agb` heißt in dieser App auf Betreiberwunsch „Hinweise zur Nutzung". Sie enthält praktische Hinweise zur Arbeit mit dem Generator. Das Kopfmenü führt mit „Hilfe" und „Hinweise zur Nutzung" direkt zu beiden Seiten; die Hilfe verlinkt `/agb` zusätzlich in jeder Sprache.

Abweichung vom haak3-Webapp-Standard für diesen lokalen UI-Entwurf: Hilfe, Kontakt, Beispiele, Projektinfo und Rechtstexte liegen im Header-Menü statt als Einzellinks im Footer. Der Footer zeigt Attribution, Unterstützung, Weitere Apps und GitHub. Die Dateiaktionen („Projekt") stehen in der Werkzeugleiste unter dem Blatt. Die Sprachwahl zeigt auf Betreiberwunsch nur Länderflaggen; die Sprachnamen bleiben als zugängliche Beschriftung der Optionen erhalten. Für Englisch dient die britische Flagge als visuelles Kürzel.

## Datenschutz

Die eingegebenen Inhalte werden lokal im Browser verarbeitet. Sie werden nicht an den Betreiber übermittelt.

Konfigurationen werden im `localStorage` des Browsers automatisch gespeichert. Sie können zusätzlich als versionierte JSON-Datei exportiert und später wieder importiert werden. Importierte Dateien werden validiert; zu große, zu komplexe oder nicht unterstützte Konfigurationen ersetzen den aktuellen Stand nicht.

## Technischer Überblick

Die App ist eine clientseitige Vite/TypeScript-Anwendung ohne Backend.

- Framework: React und TypeScript mit Vite
- Datenquellen: lokalisierte JSON-Dateien im Ordner `content/<sprache>/`
- Persistenz: `localStorage`, versionierter JSON-Import und -Export mit Migrationen und Import-Limits
- Exporte: Browser-Druckfunktion, `pdf-lib`, `docx`, `write-excel-file`, `jszip`
- Hosting: statische Auslieferung über Cloudflare Pages/Workers Assets

Die Anwendung lädt die Kriterien und Produktformate zur Laufzeit aus:

- `content/<sprache>/categories.json`
- `content/<sprache>/scales.json`
- `content/<sprache>/product-formats.json`

## Entwicklung

Voraussetzung: Node.js `26.x` (in `.nvmrc` fixiert) und npm.

```bash
npm ci
npm run dev
npm run build
npm run check:content
npm run preview
npm run test
npm run lint
npm run typecheck
```

Wichtige Skripte:

- `npm run dev`: startet den lokalen Entwicklungsserver
- `npm run build`: erstellt den Produktionsbuild in `dist/`
- `npm run check:i18n`: prüft Übersetzungsschlüssel, Leerwerte und Funktionsparameter
- `npm run check:content`: validiert die Content-JSON-Dateien und prüft ID-Kollisionen
- `npm run preview`: zeigt den Produktionsbuild lokal an
- `npm run test`: führt die Unit-Tests aus
- `npm run lint`: prüft den Code mit ESLint
- `npm run typecheck`: prüft die TypeScript-Typen ohne Build-Ausgabe
- `npm run verify`: führt Content-Validierung, Lint, Typecheck, Unit-Tests und Build aus
- `npm run verify:live`: prüft nach einem Deployment, ob die Live-Seite den aktuellen Build, Inhaltsdateien, PWA-Dateien und Security-Header ausliefert
- `npm run test:e2e`: prüft die Browser-Workflows mit Playwright

## Konfiguration

### Bearbeitbare Projekt-Config und KI-Werkzeuge

„Config herunterladen“ speichert den aktuellen Arbeitsstand als versionierte
JSON-Datei. Dieselbe Datei kann von einem externen KI-Werkzeug erzeugt und über
„Config öffnen“ direkt in den Editor geladen werden. Die Webapp überträgt dabei
keine Inhalte an einen KI-Dienst oder an den Betreiber.

Version 5 benötigt mindestens `format`, `schemaVersion`, `language` und
`selectedItems`. Vorhandene Katalogeinträge werden über ihre stabilen IDs
referenziert. Neue Inhalte müssen ausdrücklich als `customItems` und bei Bedarf
als `customCategories` definiert werden. Unbekannte Referenzen, kollidierende IDs
oder fehlerhafte Felder lehnt die Webapp vollständig ab; die aktuelle Arbeit
bleibt bestehen und die Fehlerliste kann für die Korrektur im KI-Werkzeug
kopiert werden.

- [Formatbeschreibung](docs/config-format-v5.md)
- [JSON Schema](content/config/schema-v5.json)
- [Minimales Beispiel](content/config/minimal-v5.json)
- [Vollständiges Beispiel](content/config/full-v5.json)
- [KI-Skill mit Nutzertutorial](skill/feedbackbogen-config/SKILL.md)

Die Katalog-IDs stehen weiterhin in den sprachbezogenen Dateien unter
`content/<sprache>/`. Ein eingebauter KI-Dienst, YAML und eine zusätzliche
Regel-Engine gehören nicht zum Config-Format.

### Inhaltskataloge

Die Standardkriterien, Skalen und produktformatspezifischen Kriterien werden pro Sprache in JSON gepflegt.

Vereinfachtes Schema für `content/<sprache>/categories.json`:

```json
[
  {
    "id": "<string>",
    "title": "<string>",
    "description": "<string?>",
    "items": [
      {
        "id": "<string>",
        "label": "<string>",
        "description": "<string?>"
      }
    ]
  }
]
```

Vereinfachtes Schema für `content/<sprache>/scales.json`:

```json
[
  {
    "id": "verbal_5",
    "label": "Zustimmungsskala (5 Stufen)",
    "kind": "verbal",
    "labels": [
      "trifft voll zu",
      "trifft eher zu",
      "teils/teils",
      "trifft eher nicht zu",
      "trifft nicht zu"
    ]
  }
]
```

Numerische Skalen definieren Standardwerte und Grenzen, innerhalb derer Kategorien eigene Bereiche setzen können:

```json
{
  "id": "punkte_10",
  "label": "Punktebewertung",
  "kind": "numeric",
  "defaultMin": 0,
  "defaultMax": 10,
  "minLimit": 0,
  "maxLimit": 20,
  "maxSteps": 11
}
```

Produktformate folgen in `content/<sprache>/product-formats.json` diesem Grundaufbau:

```json
{
  "groups": [
    {
      "id": "fotoprodukte",
      "title": "Fotoprodukte",
      "formats": [
        {
          "id": "fotostory",
          "title": "Fotostory",
          "criteria": [
            {
              "id": "ansprechende-bildgestaltung",
              "label": "ansprechende Bildgestaltung"
            }
          ]
        }
      ]
    }
  ]
}
```

## Exportformate

- PDF/Druck: über die Druckfunktion des Browsers
- Ausfüllbares PDF: PDF mit Formularfeldern für Bewertung und Notizen
- DOCX: editierbares Word-Dokument
- XLSX: Tabelle mit Kriterien, Punkten und Notizen
- ODT: editierbares Textdokument mit Kopfdaten, formatierten Tabellen und Feedbackbereich

Wenn Kategorien gewichtet werden, enthalten Vorschau und Exporte zusätzlich eine Auswertungsübersicht. Die Gewichtungen bilden den Rahmen für die spätere Bewertung; die Bewertung selbst wird im exportierten oder gedruckten Bogen eingetragen.

Die ODT-Kompatibilität ist vor allem auf LibreOffice/OpenOffice ausgelegt.

## Einbettung

Die Produktionsseite erlaubt keine iframe-Einbettung. CSP `frame-ancestors 'none'` und `X-Frame-Options: DENY` schützen gegen fremde Einbettung. Verlinke stattdessen direkt auf https://fbg.haak3.de.

## Grenzen, Sicherung und Barrierefreiheit

Konfigurationen dürfen höchstens 5 MB als JSON-Datei, 2.000 Zeichen pro Text, 50 Kopffelder, 1.000 ausgewählte oder eigene Kriterien und 200 eigene Kategorien enthalten. Weitere Strukturgrenzen schützen den Import. Der Editor lehnt überschreitende Änderungen ab. Regelmäßige JSON-Downloads bleiben die dauerhafte Sicherung; Browserspeicher kann gelöscht werden oder voll sein.

Ungültige gespeicherte Originaldaten werden nicht durch Standardwerte überschrieben. Ein Hinweis bietet ihren Download an. Erst ein bestätigter Import oder Reset gibt die automatische Speicherung wieder frei. Aufeinanderfolgende Texteingaben im selben Feld bilden innerhalb einer Sekunde eine Undo-Aktion; höchstens 100 Aktionen bleiben erhalten.

Die lokal gebündelte PDF-Schrift unterstützt erweitertes Latein, vereinfachtes Chinesisch und viele monochrome Emojis. Nicht unterstützte Zeichen werden vor dem Export gemeldet. Universelle Unicode-Abdeckung und komplexe Schriftsysteme werden nicht versprochen; DOCX und ODT bleiben alternative Formate. Die vollständig eingebetteten Schriften vergrößern alle PDFs auf etwa 4,8 bis 5 MB. Herkunft und Lizenzen stehen unter `assets/fonts/`.

PDFs sind nicht als vollständig getaggte, für Screenreader optimierte Dokumente ausgewiesen. DOCX/ODT bleiben editierbare Alternativen mit Überschriften und Tabellen. Reale Office-/PDF-Viewer und assistive Technik benötigen zusätzliche manuelle Prüfung.

XLSX dient als tabellarische Auswertung der Kriterien, Skalen und Gewichtungen. Dokumenttitel, Kopffelder, Fußfelder und Checklistenlayout werden in XLSX nicht übernommen. Verwende dafür PDF, DOCX oder ODT.

Der Offlinecache lädt Anwendung und Exportbibliotheken vorab. PDF-Schriften werden beim ersten Export lokal geladen und anschließend für weitere Offlineexporte zwischengespeichert. Für den ersten PDF-Export ist eine Onlineverbindung erforderlich.

## Release-Prüfung

Der GitHub-Workflow `.github/workflows/verify.yml` führt Installation aus dem Lockfile, `verify`, den npm-Sicherheitscheck und Browserprüfungen aus. Er veröffentlicht nichts. Der Build gibt alle öffentlichen Inhaltsseiten für fünf Sprachen als HTML mit Canonical, `hreflang`, Sitemap und `robots.txt` aus. Unbekannte Pfade liefern HTTP 404. Vorschau-Builds mit `CF_PAGES_BRANCH` ungleich `main`/`master` oder `SEO_NOINDEX=1` erhalten `noindex`.

Für lokale Prüfungen mit installiertem Chrome ist `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e` möglich. Der Standardlauf nutzt verwaltetes Chromium; `PLAYWRIGHT_BROWSERS=all` ergänzt Firefox und WebKit.


Vor einer Veröffentlichung müssen lokal `npm run verify`, `npm audit --audit-level=low` und `npm run test:e2e` erfolgreich laufen. Nach dem Deployment muss zusätzlich `npm run verify:live` gegen `https://fbg.haak3.de` erfolgreich sein. Dieser Live-Check prüft alle 40 statischen Inhaltsrouten, Metadaten, Sitemap, 404-Antworten, `/content/*`, PWA-Dateien und Security-Header. Bei `LIVE_URL` auf einer Vorschau-Domain prüft er zusätzlich den `X-Robots-Tag: noindex`. Indexierung und Suchanfragen sollten vor und nach dem Release in der Search Console verglichen werden.

`SoftwareApplication`-Strukturdaten werden vorerst nicht ausgegeben: Google verlangt für ein entsprechendes Rich Result eine belegbare Bewertung oder Rezension, die für dieses Werkzeug nicht vorliegt. Bewertungen werden nicht erfunden. Mobile Core Web Vitals (LCP, INP, CLS) und Suchdaten benötigen Messungen auf der veröffentlichten Domain; die lokalen Browserprüfungen ersetzen diese Felddaten nicht.

`npm run measure:mobile` misst die gebaute Startseite lokal in drei mobilen Chromium-Läufen mit gedrosseltem Netzwerk und Prozessor. Die Ergebnisse sind Laborwerte für LCP und CLS sowie eine Interaktionsdauer als INP-Näherung; der zuletzt gemessene Stand und die Grenzen stehen in `docs/seo-performance.md`.

## Wissenschaftlicher Hintergrund

Der Feedbackbogen-Generator basiert auf Arbeiten zur Systematisierung zukunftsorientierter Prüfungsformate und zur Entwicklung transparenter Feedback- und Bewertungsprozesse.

Weiterführende Informationen stehen in der Anwendung unter „Über das Projekt“.

## Repository

[https://github.com/ChristianHaake/Feedbackbogen-Generator](https://github.com/ChristianHaake/Feedbackbogen-Generator)

## Lizenz

GPL-3.0-only, siehe `LICENSE`.


## Gemeinsame Creator-Oberfläche

Kopfbereich, Sprachwahl, Footer, Dialoge und Statusmeldungen liegen als lesbarer Quellcode unter `src/creator/`. Ihre Herkunft und Prüfsummen stehen in `creator-source.lock.json`. Für ein Update im App-Checkout ausführen:

```sh
node scripts/sync-creator.mjs /pfad/zu/Agent-Memory FREIGEGEBENER_VOLLSTAENDIGER_COMMIT
npm run verify
```

Editor, Vorschau, Dokumentformate und Speicherung werden in diesem Repository gepflegt. CI und Cloudflare bauen ausschließlich aus dem App-Checkout mit `npm ci` und `npm run build`.
