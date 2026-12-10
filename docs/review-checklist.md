# Review Checklist

Use this checklist before merging changes or publishing a release.

## Content

- [ ] `npm run check:content` passes (JSON structure + ID uniqueness).
- [ ] Das Menü im Kopfbereich gruppiert die Inhalts- und Unterstützungswege in einer `nav`-Landmarke und die Rechtstexte in einer zweiten, durch einen Trenner abgesetzten Gruppe; `Escape` schließt das Menü und gibt den Fokus an den Auslöser zurück.
- [ ] Die Fußzeile bleibt kompakt: `haak3`-Attribution, lokale Verarbeitung, der orange „Unterstützen”-Link, „Weitere Apps” in der Navigations-Landmarke und das Repository-Icon. Die Rechtstexte stehen nicht nur im Kopfmenü, sondern bleiben direkt per URL erreichbar.
- [ ] Die Hilfe bietet getrennte Aktionen für Fehler und Funktionen sowie `apps@haak3.de`; die Unterstützungsseite stellt die Kaffee-Aktion vor die nicht-monetären Rückwege.
- [ ] Das Sprachmenü zeigt Flaggen mit `lang` und dem vollständigen Sprachnamen als `aria-label` je Option (zulässige kompakte Darstellung nach `ui-patterns.md`).
- [ ] User-facing strings are in German unless explicitly requested otherwise.
- [ ] No placeholder syntax (`{{…}}`) remains in source or content files.

## Code quality

- [ ] `npm run lint` passes with no new warnings.
- [ ] `npm run typecheck` passes.
- [ ] `npm test` passes.
- [ ] `npm run build` succeeds.

## Shell und Werkzeugleiste

- [ ] Der Kopfbereich zeigt Identität, den Speicherstatus als Live-Region und die Sprachwahl (44×44 px) unmittelbar neben dem Menäuslöser.
- [ ] Der Menäuslöser ist mindestens 44×44 px, nennt sich lokalisiert und schließt das Panel mit `Escape` (Fokus zurück zum Auslöser), außerhalbem Klick und Fokusverlust.
- [ ] Die Werkzeugleiste steht als eigener Bereich unter dem Blatt: Projekt-Menü zuerst (Ordner-Symbol plus Label), dann Undo und Redo als reine Symbolschaltfläfchen mit `aria-label`, Tooltip, Tastaturkürzel und ehrlichem Deaktiviert-Zustand, dann die Vorschau als sekundäre Aktion, zuletzt der primäre orangefarbene „Exportieren”-Menüknopf.
- [ ] Alle Bedienelemente der Werkzeugleiste sind mindestens 44×44 px; die Leiste bricht ohne horizontalen Überlauf bis 320 px um und erscheint nicht im Druckbild.
- [ ] Das Projekt-Menü bietet „Config laden”, „Config speichern”, einen Trenner und „Zurücksetzen” als letzte Aktion in Gefahrenfarbe; das Speichern meldet `aria-busy`.
- [ ] Standardversion, Ausnahmen mit Umfang, mitgeführte Creator-Referenz und Rückweg mit kompatiblem Datenpfad stehen in `docs/validation/standard-conformance-2026-12-10.md`.
- [ ] Das Export-Menü bündelt alle Ausgabeformate mit eigenen Symbolen; nach dem Export kehren Fokus und Scrollposition zum Auslöser zurück.

## Accessibility

- [ ] Keyboard navigation reaches every interactive control.
- [ ] Focus ring is visible on all focusable elements.
- [ ] `aria-live` regions announce dynamic status changes.
- [ ] `prefers-reduced-motion` is respected.

## Standard-Ausnahmen

- Das Sprachmenü zeigt Flaggen statt vollständiger Sprachnamen. Das entspricht der kompakten Flaggen-Darstellung aus `ui-patterns.md` („Two conformant visual presentations“, Fassung 2026-12-09) und der Schalenentscheidung vom 2026-12-09. Jede Option setzt `lang` und den vollständigen Sprachnamen als `aria-label`; die ältere Checklistenformulierung des Standards („full names, no flags“) ist überholt.

- Der Rechtstext „Hinweise zur Nutzung“ (Route `/agb`) wird in allen Sprachen mit dieser Bezeichnung statt mit „AGB“ ausgewiesen. Die Bezeichnung ist im gesamten Produkt und in den Rechtstexten konsistent; eine Umbenennung berührt rechtstextnahe Formulierungen und ist eine Betreiberentscheidung.
- Die statischen Seiten ohne JavaScript tragen Kopf- und Fußzeile als schlanke SEO-Variante der Anwendungsschale; der vollständige Editor-Shell entsteht erst mit aktivem JavaScript.
- Kopf, Werkzeugleiste, Dialog und Fußzeile verwenden die gemeinsamen Creator-Bausteine des Familien-Standards; die Referenzdateien `creator.css`, `creator-copy.ts`, `CreatorShell.tsx`, `CreatorFooter.tsx` und `creator-abnahme.md` stammen bytegetreu aus Agent-Memory und sind im `creator-source.lock.json` mit Prüfsumme vermerkt. Die fünf Dateien stammen aus dem Arbeitsbaum, weil der Standard-Commit noch nicht freigegeben ist.

- Die gemeinsamen Menüs hängen ihre Einträge erst beim Öffnen ein. Deshalb bindet die App die Projekt- und Exportaktionen per Ereignisdelegation am Dokument. Nach dem Abbrechen des Zurücksetzen-Dialogs kehrt der Fokus an den Menüauslöser zurück, weil die geklickte Menüzeile mit dem Panel verschwindet. Die Inhalts- und Rechtstexte stehen im geöffneten Kopfmenü; die statischen Seiten tragen ihre eigene vollständige Navigation.

## Data & privacy

- [ ] All processing remains client-side (`localStorage` only).
- [ ] No new outbound network calls or third-party scripts.
- [ ] Import, export, reset, and undo/redo all function correctly. Undo und Redo stehen als Symbolschaltflächen (ohne Text) in der Werkzeugleiste und als Tastaturbefehle zur Verfügung.

## Export

- [ ] PDF / print output matches the on-screen A4 preview.
- [ ] DOCX, XLSX, and ODT exports open without errors.
- [ ] Header fields, categories, items, and footer render correctly in every format.

## Deployment

- [ ] `public/_headers` CSP and security headers are appropriate.
- [ ] Der Build erzeugt statisches HTML, Canonicals und Sprachverweise für alle öffentlichen Routen; `robots.txt` und `sitemap.xml` sind vorhanden.
- [ ] Unbekannte Routen liefern HTTP 404; Vorschau-Deployments senden `noindex`.
- [ ] `LICENSE`, `package.json`, and README all declare `GPL-3.0-only`.

## Documentation

- [ ] `CHANGELOG.md` updated for user-visible changes.
- [ ] `README.md` reflects current functionality and commands.
