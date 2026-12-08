# Redesign-Korrekturen und Prüfung am 8. Dezember 2026

Ausgangspunkt: `1e6c7c2`. Maßstab: `docs/design/sheet-workspace-v1.md` und der lokal verfügbare haak3-Webapp-Standard (1.1.0-draft). Geprüft wird der Arbeitsstand dieses Changes, kein Produktionsdeployment.

## Umgesetzte Auditbefunde

1. Produktentfernung entfernt auch Kategoriegewichtung und Titelüberschreibung. Reload und JSON-Rückimport bleiben gültig.
2. Die erneute Bereichsauswahl zeigt eigene Kriterien und erhält deren Auswahl, einschließlich inline umbenannter Katalogkriterien.
3. Ein Klick in den Innenabstand des Dokumentdialogs schließt ihn nicht. Nur ein Klick außerhalb seines Rechtecks schließt und gibt den Fokus zurück.
   Auslöser werden auch bei WebKit-Mausklicks ausdrücklich erfasst. Nach Reset-Abbruch wird das Projektmenü für die Fokusrückkehr wieder geöffnet.
4. Projekt-, Informations- und Exportmenü schließen sich auch bei Tastaturaktivierung gegenseitig aus. Beim Öffnen eines Dialogs schließen offene Menüs.
5. Kriterien wechseln per Drag-and-drop sowie an Blockgrenzen mit Pfeil hoch/runter den Block. Katalogkriterien werden dafür als eigene Kriterien mit Text und Beschreibung im Ziel geführt. Undo/Redo und der bisherige Dateischemaweg bleiben nutzbar.
6. Projektaktionen stehen neben dem Logo. Die Bogenart steht rechts im Kopf, mobil darunter. Die untere Leiste enthält Undo/Redo, Vorschau/Bearbeiten und Export.
7. Der Kopf zeigt den lokalen Speicherzustand einschließlich fehlgeschlagener Speicherung und Wiederherstellung. Es gibt keine zusätzliche Datenübertragung.

## Regressionen und Usability

`tests/e2e/audit-regressions.spec.ts` deckt die sieben Befunde in acht Fällen ab. Der Dateitest lädt tatsächlich JSON herunter, verändert den aktuellen Titel und importiert den gesicherten Stand erneut. Beide Verschiebewege prüfen Undo/Redo und Reload. Die bestehenden Layouttests wurden auf die vorgesehene Headerplatzierung umgestellt.

Manuelle Sichtprüfung im lokalen Browser: Desktop und 320 CSS-Pixel, jeweils mit geöffnetem Projektmenü. Die Dateiaktionen bleiben lesbar und innerhalb des Bildschirms. Der gespeicherte Zustand steht sichtbar im Kopf. Mobil steht die Bogenart in einer eigenen Zeile. Die automatisierten Bedienabläufe ergänzen diese Sichtprüfung; sie ersetzen keine Nutzungsstudie.

## Relevante Review-Checkliste

- [x] Content, Übersetzungen, Lint, Typecheck, 140 Unit-/Integrationstests und Produktionsbuild bestanden (`npm run verify`, Node 26.8.1).
- [x] npm-Abhängigkeitsprüfung ohne bekannte Sicherheitslücken.
- [x] Keine neue Abhängigkeit, kein Server, keine zusätzliche externe Anfrage. Speicherschlüssel und Dateiversion unverändert.
- [x] README und Changelog aktualisiert; bestehende dokumentierte Ausnahmen für Flaggen-Sprachwahl und Informationslinks im Header bleiben bestehen.
- [x] Neue Regressionen für Datenhaltung, Dialogfokus, Tastaturmenüs, Speicherfehler und Verschieben.
- [x] Abschließender Browser-Gesamtlauf: 147 Fälle in Chromium/WebKit bestanden, ein browserabhängiger Druckfall planmäßig übersprungen; keine Wiederholung nötig. Alle acht neuen Regressionen bestanden in beiden Engines.
- [ ] Firefox: zeitlich begrenzter Startversuch nach 45 Sekunden ohne gestarteten Test abgebrochen. Keine Firefox-Freigabe aus diesem Lauf.

## Grenzen der Abnahme

Kein Deployment und kein `verify:live`. Echte Smartphones/Tablets, Screenreader, tatsächlicher 200-%-Browserzoom, Office-/PDF-Reader und Papierausdruck wurden in dieser Korrekturrunde nicht manuell geprüft. Die noch offenen Betreiberabnahmen aus `open-issues-2026-12-04.md` bleiben offen. Lokale Viewport- und Drucktests ersetzen diese Prüfungen nicht.
