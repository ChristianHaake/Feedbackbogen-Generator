# Standardkonformität des Feedbackbogen-Generators (Stand 10. Dezember 2026)

## Standard

- Standard: `haak3-webapps` im Repository Agent-Memory.
- Revision: `1.2.0-draft` (lt. `ui-overhaul-decisions.md`, Stand 2026-12-09).
- Geprüfter Stand: Agent-Memory `HEAD 78557c3` (Standard-Commits `f46e8db`, `5cb848a`, `543dd70`)
  zuzüglich der im Arbeitsbaum noch nicht committeten Ergänzungen vom 9./10. Dezember 2026
  (`ui-patterns.md`, `component-contracts.md`, `accessibility.md`, `review-checklist.md`
  und die erweiterte Creator-Referenz).
- Mitgeführte Creator-Referenz: Commit `d6d65ec5191edf233e68509419dbc42289eadfc2`
  (`creator-source.lock.json`, 8 von 8 Prüfsummen stimmen).
- Schalenvariante: **Default Creator / editor shell** — kompakte Fußzeile, Inhalts- und
  Rechtstexte im Kopfmenü.

## Erfüllt

- Kopfzeile, Werkzeugleiste, Dialog und Fußzeile bauen auf den gemeinsamen Creator-Bausteinen auf
  (`CreatorHeader`, `CreatorLanguageMenu`, `CreatorInfoMenu`, `CreatorActionBar`,
  `CreatorActionMenu`, `CreatorDialog`, `CreatorFooter`); `creator.css`, `creator-copy.ts`
  und `creator-abnahme.md` stammen bytegetreu aus der Referenz.
- Kopfzeile mit Identität, Speicherstatus als Live-Region, Sprachwahl (58×44 px) und
  Menäuslöser (44×44 px) mit `aria-expanded` und `aria-controls`.
- Kopfmenü mit zwei benannten `nav`-Gruppen (Information / Rechtliches), Trenner, `Escape`
  schließt und gibt den Fokus an den Auslöser zurück, dazu Außenklick und Fokusverlust.
- Sprachwahl als natives `<select>` in einem `<label>` mit lokalisiertem Namen, Flaggen als
  Text und `lang` plus vollständigem Sprachnamen als `aria-label` je Option.
- Kompakte Fußzeile: `haak3`-Attribution, lokale Verarbeitung, oranger „Unterstützen“-Link
  (121×44 px), „Weitere Apps” (97×44 px), Repository-Icon (44×44 px) mit Hover- und Fokus-Tooltip.
- Projekt-Werkzeugleiste in der Standardreihenfolge und -Beschriftung: Projekt-Menü
  („Config laden”, „Config speichern”, Trenner, „Zurücksetzen”), Undo/Redo als Symbolschaltfläfchen
  (44×44 px), „Vorschau”, primärer „Exportieren”-Knopf mit `aria-expanded`/`aria-controls`;
  Menüczeilen 44 px, eigene Symbole je Exportformat, Druck ohne Leiste, kein Überlauf bis 320 px.
- Kontaktseite, Hilfeseiten mit getrennten Fehler- und Funktionsformularen, Unterstützungsseite
  mit Kaffee-Aktion vor den Rückwegen, KI-Übersetzungsvermerke auf allen Rechtstextübersetzungen.

## Ausnahmen mit Umfang

1. **Rechtstext „Hinweise zur Nutzung” statt „AGB”.** Umfang: Route `/agb` in allen fünf
   Sprachen. Betreiberentscheidung, weil die Bezeichnung rechtstextnahe Formulierungen
   berührt.
2. **Schmale SEO-Schale.** Umfang: die 45 statischen Seiten aus `scripts/build-seo.mjs`. Sie tragen
   Kopf und Fußzeile als schlanke Lesevariante ohne Editor-Steuerung; die interaktive Schale
   entsteht erst mit aktivem JavaScript.
3. **Mobile Ersatzfläche für die Werkzeugleiste.** Umfang: Breiten unter 900 px. Dort zeigt die
   App die Reiter „Bearbeiten/Vorschau/Exportieren” mit den projekt- und Exportaktionen; die
   Leiste selbst ist dort ausgeblendet. Die geforderten Aktionen und 44-px-Ziele bleiben
   erreichbar.
4. **Fußzeilen-Landmarke — erledigt am 10. Dezember 2026.** `CreatorFooter.tsx` wurde aus dem
   Arbeitsbaum von Agent-Memory übernommen: „Weitere Apps” liegt jetzt in der
   Navigations-Landmarke (`aria-label="Information"`), Unterstützen und das Repository-Icon stehen
   daneben. Gemessen bei 320 px: „Weitere Apps” 97×44 px, „Unterstützen” 135×44 px, kein Überlauf.
5. **Aktionsbindung über das Dokument.** Umfang: Projekt- und Exportaktionen der Werkzeugleiste.
   Die gemeinsamen Menüs montieren ihre Bedienfelder erst beim Öffnen, deshalb bindet
   `src/main.ts` die Aktionen (`#config-load`, `#config-save`, `#config-reset`,
   `[data-export-format]`) per Ereignisdelegation am Dokument statt an einzelne Knoten.
   Beschriftungen, Reihenfolge und 44-px-Ziele entsprechen dem Standard.
6. **Fokus nach dem Abbrechen des Zurücksetzen-Dialogs.** Umfang: Dialog „Konfiguration
   zurücksetzen?”. Das gemeinsame Menü schließt sich beim Klick auf die Menüzeile und entfernt
   den Auslöser aus dem DOM; der Fokus kehrt deshalb an den Menüauslöser der Werkzeugleiste
   zurück statt an die entfernte Menüzeile.
7. **Kopfmenü nur im geöffneten Zustand im DOM.** Umfang: Kopfmenü der interaktiven Schale.
   Hilfe, Kontakt, Beispiele, Über das Projekt, Unterstützung und die Rechtstexte stehen als
   benannte Navigations-Landmarken im geöffneten Menüpanel. Die 45 statischen SEO-Seiten tragen
   ihre eigene vollständige Navigation und bleiben ohne JavaScript crawlbar.

## Übernahme der erweiterten Creator-Referenz

Die erweiterte Creator-Referenz (`CreatorInfoMenu`, `CreatorActionBar`, `CreatorActionMenu`,
`CreatorLanguageMenu` mit Flaggen, `creator-copy.ts` mit den Familienwortmarken, `creator.css`
und `creator-abnahme.md`) wurde am 10. Dezember 2026 bytegetreu aus dem Arbeitsbaum von
Agent-Memory übernommen und wird ohne eigene Kopien verwendet. Der Quellcommit bleibt `d6d65ec`,
weil der Stand in Agent-Memory noch nicht committet ist; die fünf geänderten Dateien stehen mit
neuer Prüfsumme und Notiz unter `pending` in `creator-source.lock.json` (8 von 8 Prüfsummen
stimmen). Der nächste Sync gegen einen freigegebenen Commit meldet die Abweichung und wird manuell
abgeglichen — der Ablauf ist in `synchronisation.md` beschrieben. Die drei übrigen verwalteten
Dateien sind unverändert.

Eingesetzte Bausteine: `CreatorHeader` mit `CreatorLanguageMenu` und `CreatorInfoMenu` im Kopf,
`CreatorActionBar` mit zwei `CreatorActionMenu` für Projekt- und Exportaktionen,
`CreatorDialog` für den Zurücksetzen-Dialog, `CreatorFooter` in der Fußzeile. Verhalten,
Beschriftungen und CSS stammen aus der Referenz; die App ergänzt nur Klassen und Beschriftungen
für die eigenen Texte.

## Merge und Live-Verifikation

- PR #94 (`codex/standard-labels-conformance`, Commit `af71612`) nach `master` gemergt (Merge `b3a5ead`), beide CI-Läufe grün.
- Vorschau `https://8650c375.feedbackbogen-generator.pages.dev`: `npm run verify:live` bestanden, 46 Playwright-Tests grün.
- Produktion (Deployment `3cc0ecf1` aus `b3a5ead`): `npm run verify:live` gegen `https://fbg.haak3.de` bestanden, 46 Playwright-Tests gegen die Produktion grün.
- PR #95 (`codex/footer-nav-weitere-apps`, Commit `02efc97`) nach `master` gemergt (Merge `f8f0846`),
  beide CI-Läufe grün. Vorschau `cb3e2993` mit `verify:live` und 57 Playwright-Tests grün.
- Produktion (Deployment `801efcb2` aus `f8f0846`): `npm run verify:live` bestanden, 57 Playwright-Tests
  gegen `https://fbg.haak3.de` grün. Live geprüft: Die Footer-Navigations-Landmarke
  (`aria-label="Information"`) enthält genau „Weitere Apps", „Unterstützen" liegt außerhalb der
  Landmarke, kein horizontaler Überlauf bei 320 px.
- Live geprüft: Projekt-Menü mit „Config laden“, „Config speichern“, Trenner und „Zurücksetzen”; Export-Menü mit „PDF drucken“, „Ausfüllbares PDF”, DOCX, XLSX, ODT; Sprachfeld mit `aria-label="Sprache"`; Kopfmenü-Auslöser mit `aria-expanded` und `aria-controls="header-info-panel"`.

## Rückweg

- Letzter freigegebener Produktionsstand vor diesem Release: Cloudflare Pages Deployment
  `d41ef97c` (Quelle `6125201`) → `https://d41ef97c.feedbackbogen-generator.pages.dev`.
- Rücksetzung: `npx wrangler rollback` gegen das Projekt `feedbackbogen-generator`.
- Kompatibler Datenpfad: Die Speicherschlüssel `bbk:config` (Schema v5), `bbk:lang` und
  `bbk:sections` bleiben unverändert; es gibt keine Datenmigration. Ältere Builds lesen
  dieselben Dateien, der Wechsel ist in beide Richtungen möglich.


## Shell alignment — 2026-12-10

Header, footer, information-menu order, contact and support layouts now follow
SocialMediaCreator's rendered support-page reference. The header measures 92px
on desktop and 65px on mobile. Reading cards are 800px wide on desktop with
16px outer gutters at 320px. Contact headings use 32px/20px; the support page
preserves the operator-selected 32px title, large invitation, warm hero,
coffee action and separate non-financial feedback section. This visible title
size intentionally follows the requested live reference over the draft's
small-title example. App logos, existing routes and product-specific text remain.

Information routes are ordered Help, Examples where available, About,
Educator guidance where applicable, Contact, Support, followed by separated
legal routes and secondary tools. The compact footer groups haak3/local
processing, Support, More apps, then the existing public-repository link.

These are local implementation and browser-verification changes, not a
production deployment or a claim of full accessibility conformance.
