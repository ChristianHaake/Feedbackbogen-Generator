# Review Checklist

Use this checklist before merging changes or publishing a release.

## Content

- [ ] `npm run check:content` passes (JSON structure + ID uniqueness).
- [ ] Inhaltsseiten erreichen Hilfe, Kontakt, Beispiele, Über, Unterstützen, Hinweise zur Nutzung, Datenschutz und Impressum über die Fußzeile; der Kontaktlink bleibt bei 320/360 px erreichbar. Das Menü im Kopfbereich darf dieselben Ziele zusätzlich anbieten.
- [ ] Die Hilfe bietet getrennte Aktionen für Fehler und Funktionen sowie `apps@haak3.de`; die Unterstützungsseite stellt die Kaffee-Aktion vor die nicht-monetären Rückwege.
- [ ] Das Sprachmenü zeigt vollständige Sprachnamen ohne Flaggen (Ausnahme siehe „Standard-Ausnahmen“).
- [ ] User-facing strings are in German unless explicitly requested otherwise.
- [ ] No placeholder syntax (`{{…}}`) remains in source or content files.

## Code quality

- [ ] `npm run lint` passes with no new warnings.
- [ ] `npm run typecheck` passes.
- [ ] `npm test` passes.
- [ ] `npm run build` succeeds.

## Accessibility

- [ ] Keyboard navigation reaches every interactive control.
- [ ] Focus ring is visible on all focusable elements.
- [ ] `aria-live` regions announce dynamic status changes.
- [ ] `prefers-reduced-motion` is respected.

## Standard-Ausnahmen

- Die Fußzeile führt wieder alle vom Standard verlangten Ziele (Hilfe, Kontakt, Beispiele, Über das Projekt, Unterstützen, Hinweise zur Nutzung, Datenschutz, Impressum). Die zusätzlichen Inhaltslinks im Menü des Kopfbereichs bleiben zulässig, ersetzen die Fußzeile aber nicht.

- Das Sprachmenü zeigt Flaggen statt vollständiger Sprachnamen. Der Standard verlangt volle Namen ohne Flaggen; die App zeigt bewusst Flaggen, behält den vollständigen Sprachnamen aber als zugänglichen Namen jeder Option (`aria-label`), damit Screenreader weiterhin „Deutsch“ und Co. vorlesen. Der abweichende Standard-Text (`ui-patterns.md`, Language selection) bleibt unangetastet.

- Der Rechtstext „Hinweise zur Nutzung“ (Route `/agb`) wird in allen Sprachen mit dieser Bezeichnung statt mit „AGB“ ausgewiesen. Die Bezeichnung ist im gesamten Produkt und in den Rechtstexten konsistent; eine Umbenennung berührt rechtstextnahe Formulierungen und ist eine Betreiberentscheidung.
- Die statischen Seiten ohne JavaScript tragen Kopf- und Fußzeile als schlanke SEO-Variante der Anwendungsschale; der vollständige Editor-Shell entsteht erst mit aktivem JavaScript.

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
