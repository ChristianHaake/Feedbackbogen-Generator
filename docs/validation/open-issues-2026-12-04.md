# Prüfstand der offenen Issues am 4. Dezember 2026

Ausgangspunkt ist `master` bei `32f0ee3`. Die Korrekturen aus PR #77 sind mit `adedbb4` auf `stage` gemergt. Die [eindeutige Stage-Vorschau](https://4f843000.feedbackbogen-generator.pages.dev/) wurde zusätzlich zum lokalen Build geprüft. Automatisierte und visuelle Prüfungen ersetzen die persönliche Abnahme nicht.

## Technische Prüfung

- `npm run verify`: Content, fünf Sprachkataloge, Lint, Typprüfung, 140 Unit- und Integrationstests sowie Produktionsbuild bestanden.
- `npm run test:e2e`: 65 Browserfälle in Chromium bestanden. Dazu gehören der JSON-Datei-Rückweg, Dokumentexporte, die 0–15-Punkte-Skala als Standard nach einem Reload und die fünf Sprachabläufe.
- Der Footer-Test öffnet „Weitere Apps“ bei 320 und 360 CSS-Pixeln in einem neuen Tab, kehrt zum unveränderten Arbeitstitel zurück und prüft ihn nach einem Reload.
- Auf der aktuellen Stage-Vorschau wurde Chrome auf macOS über das Browsermenü tatsächlich auf 200 % gestellt. Die Startseite und `/en/privacy` wurden visuell geprüft: Der Footer-Link, der Rechtstext-Hinweis und der direkte Link zur deutschen Fassung blieben sichtbar; an den geprüften Ansichten war kein horizontaler Seitenüberlauf erkennbar. Danach wurde der Zoom wieder auf 100 % gestellt. Dies ist ein visueller Desktop-Test, keine Messung aller Routen oder ein Test auf einem echten Mobilgerät.
- Alle zwölf übersetzten Rechtstext-Routen enthalten oben den KI-Hinweis und einen direkten Link zur deutschen Fassung. Der Browserfall prüft die statische HTML-Ausgabe, die sichtbare App-Seite, die Druckdarstellung, 320 CSS-Pixel sowie exemplarisch 360 und 1440 CSS-Pixel. Ein Chromium-Druck-PDF wurde erzeugt.
- Die eindeutige [Cloudflare-Vorschau für `96a94ab`](https://06ac036c.feedbackbogen-generator.pages.dev/) bestand `LIVE_URL=… npm run verify:live`: aktuelle Assets, alle 40 statischen Seiten, Sprachmetadaten, Sitemap, Preview-`noindex` und 404. Mit `E2E_BASE_URL=… npx playwright test tests/e2e/grade-points.spec.ts tests/e2e/seo.spec.ts tests/e2e/redesign.spec.ts --project=chromium` bestanden 17 weitere Fälle direkt auf dieser Vorschau. Darunter sind der Footer-Rückweg mit erhaltenem Arbeitstitel, alle fünf Sprachabläufe und die zwölf Rechtstext-Hinweise. Der Live-Check und drei gezielte E2E-Fälle bestanden auch auf der gemergten Stage-Vorschau `adedbb4`.

## Noch erforderliche Abnahme

- **#72 und #68:** Die persönliche Prüfung auf echtem Smartphone und Tablet, mit Screenreader, im PDF-Reader (gespeicherte Radiowerte 0 und 15) und als A4-Papierausdruck ist laut Rückmeldung des Betreibers noch offen. Ergebnisse, Geräte/Browser und der geprüfte Commit müssen protokolliert werden.
- **#74:** Der Betreiber muss die vier übersetzten Rechtstext-Fassungen gegen die aktuelle deutsche Fassung, die tatsächlichen Datenflüsse und die Kontaktdaten prüfen und freigeben. Die übersetzten Datenschutzhinweise fassen die Abschnitte des deutschen Originals zusammen; eine sprachliche oder rechtliche Freigabe dieses Stands ist nicht belegt.

Die Issues mit diesen Abnahmeanforderungen bleiben bis zum dokumentierten Ergebnis offen.

Ein erster CI-Lauf von PR #77 mit Chromium, Firefox und WebKit fand bei einem zusätzlich getesteten 160-CSS-Pixel-Fenster unter Linux 15 Pixel Überlauf. Diese Breite entspricht 200 % Zoom eines 320-Pixel-Fensters und ist nicht die im Issue verlangte Kombination aus 320/360 CSS-Pixeln und 200 % Zoom auf einem üblichen Desktopfenster. Der automatisierte Test wurde auf die geforderten 320/360 CSS-Pixel begrenzt; der tatsächliche 200-%-Zoom wurde separat wie oben beschrieben geprüft.
