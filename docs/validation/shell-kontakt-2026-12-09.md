# Prüfstand der Schale am 9. Dezember 2026

Grundlage ist der Standard `haak3-webapps` in der Fassung `1.1.0-draft`. Der Stand wurde mit PR #87 (Commit `52fb9ae`, Merge `3f26245`) auf `stage` gemergt.

## Umgesetzte Punkte

- **Footer-Navigation:** Hilfe, Kontakt, Beispiele, Über das Projekt, Hinweise zur Nutzung, Datenschutz und Impressum sind sichtbar verlinkt; „Weitere Apps" steht bei der informativen Navigation, der Support-Button bleibt gefüllter Action-Orange-Link, Rechtstexte liegen nicht mehr nur im Kopfmenü. Die Creator-Dateien entsprechen wieder dem Referenzstand (`creator-source.lock.json`, 8 von 8 Prüfsummen stimmen). **Überholt am selben Tag:** Der Betreiber legt die Footer-Links zurück ins Kopfmenü; Stand ist `docs/validation/toolbar-footer-2026-12-09.md`.
- **Kontaktseite:** `/kontakt` in fünf Sprachen mit Feedback-Formularen, `apps@haak3.de` und Creator-Profilen mit lokalen Inline-SVG-Icons, sichtbaren Plattformnamen und 44×44-px-Touch-Zielen. Die Route ist im Builder, in der Sitemap, in der Vite-Allowlist und in der Live-Prüfung verdrahtet.
- **Statisches SEO-Markup:** Die ohne JavaScript ausgelieferten Seiten tragen Kopf- und Fußzeile mit vollständiger Navigation. 45 statt 40 Seiten; `verify-seo-output.mjs` und `verify-live-deploy.mjs` sind entsprechend erweitert.
- **Sprachauswahl:** Flaggen statt vollständiger Sprachnamen (Betreiberwunsch). Jede Auswahl behält den vollständigen Sprachnamen als `aria-label`, damit Screenreader weiterhin die Sprache vorlesen. Abweichung dokumentiert in `docs/review-checklist.md`.

## Technische Prüfung

- `npm run verify`: Content, fünf Sprachkataloge, Lint, Typprüfung, 142 Unit- und Integrationstests sowie Produktionsbuild bestanden; 45 statische Seiten verifiziert.
- `npm run test:e2e`: 77 Browserfälle in Chromium bestanden. Der verwaltete Chromium war in diesem Cache nicht installiert, der Lauf nutzte deshalb den System-Chrome (`PLAYWRIGHT_CHANNEL=chrome`).
- Footer-Messung bei 320, 360 und 1440 CSS-Pixeln: alle elf Links sichtbar, je 44 Pixel hoch, kein horizontaler Überlauf.
- Stage-Vorschau `https://76542970.feedbackbogen-generator.pages.dev` (Commit `3f26245`) bestand `LIVE_URL=… npm run verify:live`: aktuelle Assets, alle 45 statischen Seiten, Sprachmetadaten, Sitemap, Preview-`noindex` und 404. 18 gezielte E2E-Fälle bestanden direkt auf dieser Vorschau.
- **Produktion:** Der Merge `stage` → `master` erfolgte mit PR #88 (Merge-Commit `e22f88b`). Die CI auf `master` bestand. `npm run verify:live` gegen `https://fbg.haak3.de` ist grün: aktuelle Assets, alle 45 statischen Seiten, Sprachmetadaten, Sitemap, `robots.txt` und 404. `/kontakt`, `/en/kontakt` und `/fr/kontakt` liefern 200; die Metadaten der Kontaktseite stimmen.

## Offen

- Persönliche Abnahme auf Smartphone, Screenreader, 200-%-Zoom und als A4-Ausdruck; der Betreiber prüft die Kontakt- und Rechtstextseiten.
- Der Rechtstext heißt weiterhin „Hinweise zur Nutzung“ statt „AGB“; die Umbenennung ist eine Betreiberentscheidung.
