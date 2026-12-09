# Kompakte Schale und Projekt-Werkzeugleiste (9. Dezember 2026)

## Grundlage

Geprüft wurde der aktuelle Standard `haak3-webapps` in Agent-Memory (HEAD `78557c3`,
Standard-Commits `f46e8db`, `5cb848a`, `543dd70`), genauer die Schalenentscheidung
`ui-overhaul-decisions.md` vom 2026-12-09 („Shell refinement: header menu, flag language
selector, and compact footer”) sowie `ui-patterns.md` und `component-contracts.md`.

## Befund vor der Umsetzung

- **Fußzeile:** Die Inhaltslinks lagen nur im Menü des Kopfbereichs und die Fußzeile war
  kompakt. Der Standard nennt genau das als **Default Creator / editor shell**; die Voll-Link-Fußzeile
  gilt nur für Apps ohne Kopfmenü. Nach der zwischenzeitlichen Änderung, die alle Links in
  die Fußzeile zurückholte, war die App deshalb wieder abweichend.
- **Kopfmenü:** Alle acht Einträge lagen in einer flachen Liste ohne `nav`-Landmarke, ohne
  Trenner und ohne eigene Benennung für die Rechtstexte.
- **Projekt-Werkzeugleiste:** Das Projekt-Menü stand hinter Undo, Redo und Vorschau; die
  Menüeinträge waren ohne Reihenfolge, ohne Trenner und ohne Gefahrenfarbe, der Export-Knopf
  war 36 px hoch, die Menüzeilen unter 44 px und beide PDF-Ausgaben nutzten dasselbe Symbol.
- **Sprachwahl:** Flaggen galten im App-Checkliste als Abweichung. Der aktuelle Standard führt
  die kompakte Flaggen-Darstellung ausdrücklich als konform („Two conformant visual
  presentations”).

## Umsetzung

- **Kompakte Fußzeile:** `haak3`-Attribution, lokale Verarbeitung, oranger „Unterstützen“-Link
  in der Navigations-Landmarke, „Weitere Apps” und das Repository-Icon mit Hover- und Fokus-Tooltip.
- **Kopfmenü:** Zwei Gruppen mit eigener `nav`-Landmarke und lokalisierten Namen
  (Information und Rechtliches), dazwischen ein Trenner; der Auslöser hat den lokalisierten
  Namen „Informationen und Einstellungen”.
- **Projekt-Werkzeugleiste:** Reihenfolge Projekt-Menü (Ordner-Symbol, Label „Projekt”) →
  Undo/Redo als reine Symbolschaltfläfchen mit `aria-label`, Tooltip, Tastaturkürzel und ehrlichem
  Deaktiviert-Zustand → Vorschau mit Auge-Symbol → primärer orangefarbener „Exportieren”-Knopf.
  Das Projekt-Menü enthält „Config öffnen”, „Config herunterladen”, einen Trenner und
  „Zurücksetzen” als letzte Aktion in Gefahrenfarbe; das Speichern meldet `aria-busy`.
- **Menü:** Alle Zeilen mindestens 44×44 px; `Escape`, Außenklick und Fokusverlust schließen das
  Panel, `Escape` gibt den Fokus an den Auslöser zurück; nach dem Export kehren Fokus und
  Scrollposition zum Export-Knopf zurück.
- **Sprachwahl:** Die Flaggen bleiben. `docs/review-checklist.md` führt sie nicht mehr als
  Abweichung, sondern als die im Standard beschriebene kompakte Darstellung.

## Prüfungen

- `npm run verify`: check:content, check:i18n, lint, typecheck, 142 Unit-Tests, Build mit
  45 SEO-Seiten — grün.
- `npx playwright test tests/e2e/app.spec.ts`: 46 Tests grün, darunter Kopfmenü-Gruppen,
  Escape mit Fokusrückgabe, kompakte Fußzeile bei 320 px und die Reihenfolge und Zielflächen
  der Projekt-Werkzeugleiste.
- Screenshots der geprüften Zustände wurden lokal erstellt und nicht versioniert (Prüfbilder, keine Produktdateien).
- **Nachmessung gegen die Vorgabe:** Undo und Redo maßen 40×44 px (Icon-only verlangt 44×44 px) und sind jetzt 44×44 px; der Export-Knopf hatte weder `aria-expanded` noch `aria-controls` und führt jetzt das Panel `export-menu-panel`; das `aria-busy` des Speicherns wird auch im Fehlerfall zuverlässig aufgehoben. Gemessen bei 1440, 1024 und 901 px: Projekt 115×44 px, Undo/Redo 44×44 px, Vorschau 105×44 px, Exportieren 148×44 px, alle Menüczeilen 44 px, kein horizontaler Überlauf.
- Live-Verifikation nach dem Merge dokumentiert in diesem Protokoll.

### Nachmessung der Action-Bar gegen die Projekt-Vorgabe (9. Dezember 2026, PR #93)

- Undo und Redo maßen 40×44 px und sind jetzt 44×44 px; der Export-Knopf hatte weder `aria-expanded` noch `aria-controls` und führt jetzt das Panel `export-menu-panel`; das `aria-busy` des Speicherns wird auch im Fehlerfall aufgehoben.
- Merge PR #93 (`codex/actionbar-contract`, Commit `35eec22`) nach `master` (Merge `52dd3c9`), beide CI-Läufe grün.
- Produktion (Deployment `1e5b98e9` aus `52dd3c9`): `npm run verify:live` bestanden, 46 Playwright-Tests gegen `https://fbg.haak3.de` grün. Live gemessen: Undo und Redo 44×44 px, Export-Knopf 148×44 px mit `aria-expanded="false"` und `aria-controls="export-menu-panel"`.

## Merge und Live-Verifikation

- PR #92 (`codex/compact-shell-actionbar`, Commit `3d397a5`) nach `master` gemergt (Merge `60c69d2`). Beide CI-Läufe grün.
- Vorschau `https://e1b93ee8.feedbackbogen-generator.pages.dev`: `npm run verify:live` bestanden, 46 Playwright-Tests in `tests/e2e/app.spec.ts` grün.
- Produktion: Deployment `5e4656d3` aus `60c69d2`. `npm run verify:live` gegen `https://fbg.haak3.de` bestanden (45 SEO-Seiten, Sitemap, robots, 404), 46 Playwright-Tests gegen die Produktion grün.
- Live geprüft: Fußzeile mit `haak3`, „Unterstützen”, „Weitere Apps” und Repository-Icon bei genau einer Navigation; Kopfmenü mit den Gruppen „Information“ und „Rechtliches“; Werkzeugleiste in der Reihenfolge Projekt-Menü, Undo, Redo, Vorschau mit primärem „Exportieren”-Knopf in 44 px Höhe.
