# Standard-Abgleich Fußzeile, Hilfe und Unterstützung (9. Dezember 2026)

> **Überholt am selben Tag.** Die hier beschriebene Voll-Link-Fußzeile widerspricht der
> kompakten Creator-Schale des aktuellen Standards. Der gültige Stand steht in
> `docs/validation/compact-shell-actionbar-2026-12-09.md`. Die Hilfeseiten und die
> Unterstützungsseiten aus diesem Protokoll bleiben unberührt.

## Grundlage

Geprüft wurde der aktuelle Stand des Standards `haak3-webapps` im Repository Agent-Memory
(HEAD `78557c3`, Standard-Commits `f46e8db`, `5cb848a`, `543dd70`), nicht mehr der ältere
Referenzstand `d6d65ec`. Geprüfte Vorgaben:

- `docs/ui-patterns.md`: Die Fußzeile verlinkt Hilfe, Kontakt, Beispiele, Über, Unterstützen,
  Hinweise zur Nutzung, Datenschutz und Impressum. Wesentliche Rechtstexte dürfen nicht in
  Menüs verborgen bleiben. „Weitere Apps“ steht sichtbar bei der informativen Navigation.
  Der Kontaktlink bleibt bei 320 und 360 px erreichbar. Die Unterstützungsseite stellt die
  Kaffee-Aktion vor die nicht-monetären Rückwege und erklärt, dass der Anbieter erst nach
  der Aktivierung kontaktiert wird.
- `docs/contact-and-feedback.md`: Kontaktseite mit `apps@haak3.de`, Creator-Profilen mit
  sichtbarem Plattformnamen und lokalem Icon, getrennte Fehler- und Funktionsformulare
  (69a50efc / 50d4fc51).
- `docs/content-and-legal-pages.md`: KI-Transparenzhinweis auf jeder übersetzten Fassung von
  AGB, Datenschutz und Impressum mit Verweis auf die deutsche Fassung.
- `docs/review-checklist.md`: Prüfpunkte zu Fußzeile, Kontakt und Unterstützung.

## Befund vor der Umsetzung

- Die Fußzeile der Anwendung führte nur Attribution, Unterstützen, Weitere Apps und GitHub
  (Stand PR #89). Hilfe, Kontakt, Beispiele, Über das Projekt und die Rechtstexte lagen
  ausschließlich im Menü des Kopfbereichs. Abweichung.
- Die Hilfeseite bot nur `apps@haak3.de`, keine getrennten Formularaktionen. Abweichung.
- Die Unterstützungsseite nannte keine Aktivierung beim Anbieter. Abweichung.

Bereits erfüllt und unverändert: Kontaktseite `/kontakt` in fünf Sprachen,
KI-Übersetzungsvermerke auf allen übersetzten Rechtstextseiten, „Weitere Apps“ als
Creator-Komponente, statische SEO-Fußzeile mit vollständiger Navigation, Creator-Lock 8 von 8.

## Umsetzung

- `src/ui/react-shell.tsx`: Fußzeilennavigation wiederhergestellt. Hilfe, Kontakt, Beispiele und
  Über das Projekt stehen im Navigationsbereich, Hinweise zur Nutzung, Datenschutz und
  Impressum als sichtbare Rechtstexte daneben, GitHub bleibt als Repository-Link.
  Genau ein `<nav>` in der Fußzeile.
- Das Menü im Kopfbereich behält dieselben Ziele zusätzlich; es ersetzt die Fußzeile nicht.
- `content/help.md` und die vier übersetzungen: getrennte Fehler- und Funktionsformulare plus
  `apps@haak3.de` für allgemeine Fragen und Datenschutzanfragen.
- `content/support.md` und die vier übersetzungen: Hinweis, dass Buy Me a Coffee erst nach
  der Bestätigung auf der Anbieterseite kontaktiert wird.

## Prüfungen

- `npm run verify`: check:content, check:i18n, lint, typecheck, 142 Unit-Tests, Build mit
  45 SEO-Seiten, alle grün.
- `npx playwright test tests/e2e/app.spec.ts`: 44 Tests grün, darunter Fußzeilennavigation,
  Kontaktlink bei 320 px, Hilfeseite mit beiden Formularen und die Kaffee-Aktion auf der
  Unterstützungsseite oberhalb der Formulare.
- Live-Verifikation nach dem Merge dokumentiert im selben Protokoll.

## Merge und Live-Verifikation

- PR #90 (`codex/standard-footer-navigation`, Commit `c571322`) nach `stage` gemergt (Merge `7db352f`), PR #91 (`stage` → `master`, Merge `eff16de`). Beide CI-Läufe grün.
- Vorschau des Branches: `https://c7d5902e.feedbackbogen-generator.pages.dev` — `npm run verify:live` bestanden (45 SEO-Seiten, Sitemap, robots, noindex, 404), 44 Playwright-Tests in `tests/e2e/app.spec.ts` grün.
- Produktion: Deployment `3d6123fe` aus `eff16de` auf `master`. `npm run verify:live` gegen `https://fbg.haak3.de` bestanden, 44 Playwright-Tests gegen die Produktion grün.
- Live geprüft: Die Fußzeile enthält genau eine Navigation mit „Unterstützen“, Hilfe, Kontakt, Beispiele, Über das Projekt, Weitere Apps, Hinweise zur Nutzung, Datenschutz, Impressum und GitHub. Die Hilfeseite verlinkt beide Formulare (69a50efc, 50d4fc51) und `apps@haak3.de`; die Unterstützungsseite stellt die Kaffee-Aktion vor die Formulare.
