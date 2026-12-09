# Werkzeugleiste, Kopfmenü und Fußzeile (9. Dezember 2026)

## Betreiberentscheidung

- „Projekt" (Config herunterladen, Config öffnen, Zurücksetzen) wandert aus dem Kopfbereich in die Werkzeugleiste unter dem Blatt, direkt neben „Vorschau".
- „Rückgändig" und „Wiederholen" bleiben als reine Symbolschaltflächen in der Werkzeugleiste erhalten; die sichtbare Beschriftung entfällt. Der zugängliche Name und die Tastaturbefehle (Strg/Cmd+Z, Strg/Cmd+Shift+Z) bleiben unverändert.
- Die sichtbare Beschriftung „Sprache" vor der Flaggen-Auswahl entfällt. Die Auswahl behält den vollständigen Sprachnamen als zugänglichen Namen jeder Option.
- Hilfe, Kontakt, Beispiele, Über das Projekt, Unterstützen, Hinweise zur Nutzung, Datenschutz und Impressum liegen im Hamburger-Menü des Kopfs. Der Footer zeigt nur Attribution, Unterstützen, Weitere Apps und GitHub. **Überholt am selben Tag:** Der aktuelle Standard verlangt die Inhaltslinks in der Fußzeile; die Fußzeile führt sie wieder, das Kopfmenü behält sie zusätzlich (Stand: `docs/validation/standard-footer-navigation-2026-12-09.md`).

## Begründung

Die Bedienelemente des Bogens gehören an das Blatt; der Kopfbereich bleibt eine schmale Schale mit Formatwahl, Sprachwahl und Menü. Die Fußzeile trägt nur noch die dauerhaft sichtbaren Ziele (Unterstützen, Weitere Apps, GitHub); alle Inhaltsseiten bleiben über das Menü erreichbar. Das entspricht wieder der in `README.md` beschriebenen Gestaltung und löst die Entscheidung vom 9. Dezember 2026 (`docs/validation/shell-kontakt-2026-12-09.md`) auf, die dortigen Links wieder in den Footer zurückzuholen.

## Auswirkungen

- `src/creator/*` bleibt unverändert; die Prüfsummen in `creator-source.lock.json` gelten weiter.
- Die statischen SEO-Seiten behalten ihre eigene schlanke Fußzeile.
## Prüfungen

- `npm run lint`, `npm run typecheck`, `npm test -- --run` (142 Tests), `npx playwright test` (77 Tests), `npm run check:content`, `npm run check:i18n`, `npm run build` (45 SEO-Seiten): alle grün.
- Manuell im eingebetteten Browser gegen den lokalen Build (`vite preview`, 1440 px und 390 px): Projektmenü öffnet aus der Werkzeugleiste nach oben, Exportieren-Pill unverändert, Hamburger-Menü enthält alle Inhaltsseiten, Fußzeile ohne Einzellinks, kein horizontaler Überlauf bei 390 px.
- Tastatur-Undo manuell geprüft: Fokus im Formularfeld lässt Strg+Z die Browser-interne Textkorrektur tun (App-Undo greift nicht hinein); nach Verlassen des Feldes macht Strg+Z die Änderung rückgängig und Strg+Shift+Z stellt sie wieder her. Kriterien hinzufügen → Strg+Z entfernt sie → Strg+Shift+Z stellt sie wieder her.
- Die statischen SEO-Seiten behalten ihre vollständige Fußzeile mit allen Links (Krawlbarkeit vor Layout); sie unterscheiden sich bewusst von der App-Fußzeile.
- Testanpassungen: die Navigation zu den Inhaltsseiten läuft über das Kopfmenü, „Hinweise zur Nutzung" hat einen eigenen Menüeintrag; Undo/Redo bleiben über die ursprünglichen Schaltflächen-Tests abgedeckt.

## Produktionsmerge und Live-Verifikation

- PR #89 (`codex/toolbar-undo-icons`, Commit `e8dc72d`) nach `master` gemerged (Merge `4fe331f`); Cloudflare Workers Builds hat ausgeliefert.
- Produktion liefert `assets/index-CB_RhYcW.js`; MD5 identisch zum lokalen Build (`39be277da4f31a9c6caf950379980c19`). `npm run verify:live` bestanden (45 SEO-Seiten, SW, Manifest, Sitemap, 404).
- Live geprüft (https://fbg.haak3.de/, nach Service-Worker-Update): Werkzeugleiste mit Undo/Redo-Icons (40 px, kein Text), Vorschau, Projekt (öffnet mit Config herunterladen/öffnen/Zurücksetzen), Exportieren; Kopf ohne Projektmenü und ohne sichtbares „Sprache“-Label; Fußzeile nur haak3, Unterstützen, Weitere Apps, GitHub; Hamburger-Menü mit allen acht Inhaltslinks; kein horizontaler Überlauf.
