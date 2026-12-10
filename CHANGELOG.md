# Changelog

Alle wesentlichen Änderungen am Feedbackbogen-Generator werden in dieser Datei dokumentiert.

Das Format orientiert sich an [Keep a Changelog](https://keepachangelog.com/de/1.1.0/). Das Projekt verwendet [Semantic Versioning](https://semver.org/lang/de/).

> Die Einträge bis zum 10. Juni 2026 wurden rückwirkend aus der Commit-Historie rekonstruiert. Da für diesen Zeitraum keine Git-Tags oder GitHub-Releases existieren, fasst Version 1.0.0 den stabilisierten Projektstand vom 30. Mai 2026 zusammen.

## [Unreleased]

- Kopf, Werkzeugleiste, Dialog und Fußzeile bauen jetzt auf den gemeinsamen Creator-Bausteinen des Familien-Standards auf (Kopfinformationen-Menü, Aktionsleiste, Aktionsmenüs, Dialog, Fußzeile); die Referenzdateien wurden bytegetreu übernommen und im Creator-Ledger mit neuer Prüfsumme vermerkt.
- Projekt- und Exportaktionen hängen an einer Ereignisdelegation am Dokument, weil die gemeinsamen Menüs ihre Einträge erst beim Öffnen einhängen. Beschriftungen, Reihenfolge und 44-px-Ziele bleiben unverändert.
- Nach dem Abbrechen des Zurücksetzen-Dialogs kehrt der Fokus an den Menüauslöser der Werkzeugleiste zurück, weil das gemeinsame Menü seine Zeile beim Klick schließt.
- Footer-Navigation entspricht dem Familien-Standard: Hilfe, Kontakt, Beispiele, Über das Projekt, Hinweise zur Nutzung, Datenschutz und Impressum sind sichtbar verlinkt, der Link „Weitere Apps” steht bei der informativen Navigation, und Rechtstexte liegen nicht mehr nur im Kopfmenü.
- Die Fußzeile bleibt kompakt (Attribution, lokale Verarbeitung, „Unterstützen”, „Weitere Apps”, GitHub); die Inhalts- und Rechtstexte liegen im Menü des Kopfbereichs, jetzt getrennt in zwei benannten Gruppen mit Trenner. Das entspricht der kompakten Creator-Schale des Familien-Standards.
- Die Projekt-Werkzeugleiste folgt der Standardreihenfolge: Projekt-Menü mit Öffnen, Speichern, Trenner und Zurücksetzen, danach Undo/Redo als Symbolschaltfläfchen, Vorschau und der primäre „Exportieren”-Knopf. Alle Bedienelemente sind mindestens 44×44 px.
- Die Aktionsbeschriftungen folgen der Familien-Wortmarke: „Config laden” und „Config speichern” im Projekt-Menü, „PDF drucken” als erste Exportzeile. Kopfmenü und Export-Knopf melden ihren öffnungszustand mit „aria-expanded” und „aria-controls”, das Sprachfeld trägt seinen lokalisierten Namen als „aria-label”.
- „Weitere Apps” liegt jetzt in der Navigations-Landmarke der Fußzeile, getrennt von „Unterstützen” und dem Repository-Icon.
- Die Hilfeseite bietet getrennte Formulare für Fehler und Funktionen zusätzlich zu `apps@haak3.de`; die Unterstützungsseite weist darauf hin, dass der Anbieter erst nach der Bestätigung auf der Anbieterseite kontaktiert wird.
- Neue Kontaktseite unter `/kontakt` in fünf Sprachen mit Feedback-Formularen, `apps@haak3.de` und Creator-Profilen inklusive lokaler Icons und 44×44-px-Touch-Zielen.
- Das Sprachmenü zeigt Flaggen; jede Auswahl behält den vollständigen Sprachnamen als zugänglichen Namen, damit Screenreader weiterhin die Sprache vorlesen.
- Statische Seiten für Crawler erhalten Kopf- und Fußzeile mit vollständiger Navigation, Kontaktseite, Canonicals und Sprachverweisen; 45 statt 40 Seiten in Sitemap und Live-Prüfung.

## [2.2.0] - 2026-12-08

- Projektaktionen und Bogenart stehen entsprechend dem Blattentwurf im Kopf; der Speicherstatus zeigt lokale Sicherung und Fehler sichtbar an.
- Produktentfernung bereinigt Titel und Gewichtung. Erneute Bereichsauswahl erhält eigene und umbenannte Kriterien.
- Kriterien lassen sich per Ziehen und Pfeiltasten zwischen Blöcken verschieben; Undo/Redo und versionierte Projektdateien erhalten den neuen Stand.
- Dialoginnenraum schließt die Bearbeitung nicht mehr versehentlich. Menüs schließen sich auch bei Tastaturbedienung gegenseitig aus.

- Auf schmalen Bildschirmen stehen die Bearbeiten-Schaltflächen für Bereiche, Kopfdaten und Fußzeile im Layout statt über Blattinhalten. Sprachwahl und Menü stehen im mobilen Kopfbereich beieinander.
- Die KI-Hinweise auf übersetzten Rechtstexten verlinken direkt auf die jeweilige deutsche Fassung und bleiben beim Drucken sichtbar.
- Öffentliche Seiten werden für fünf Sprachen als direkt lesbares HTML gebaut; jede Route hat eigene Metadaten, Canonical und Sprachverweise. Sitemap und `robots.txt` ergänzen die Auslieferung, unbekannte Pfade liefern 404 und Vorschau-Builds `noindex`.
- Die Startseite erklärt den Generator mit direktem Editor-Einstieg. Präsentations-, Podcast- und Projektbeispiele sind fachlich ausgearbeitet und öffnen jeweils einen eigenen editierbaren Startbogen.
- Vier verwundbare Entwicklungsabhängigkeiten (`cross-spawn`, `glob`, `minimatch`, `terser`) im Lockfile aktualisiert.
- Direkter Einstieg über Kriterien, Projektdatei oder Präsentationsbeispiel. Kopffelder und Fußzeile sind einklappbar.
- Sprachmenü mit fünf Flaggen und zugänglichen Sprachnamen; lokalisierte Inhaltsseiten einschließlich Beispielen und Nutzungshinweisen.
- Header-Menü mit Kaffee-Symbol bei „Unterstützen“ und Impressum am Ende; Drei-Schritte-Hilfe wieder als weiße Karte.
- Feste Notenpunkteskala 0–15 für Vorschau, Config und alle Exportformate.
- Blattzentrierter Editor mit einem Einfügeknopf, verschiebbaren Blöcken und Kriterien, Projektmenü und unterer Leiste für Vorschau, Undo/Redo und Export.
- Produktformate im Blattdialog nach Gruppen auswählen; nach der Formatwahl bleiben Gruppen, Formate und Kriterien samt Skala und Gewichtung in drei Spalten sichtbar. Mobil stehen die Spalten untereinander.
- Bewertungsbereiche im Blattdialog mit Spalten für Bereiche, Kriterien und Einstellungen auswählen. Eine feste Aktionsleiste erlaubt mit „Hinzufügen“ mehrere Auswahlen in einem Durchlauf; „Fertig“ schließt nach dem Speichern.
- Die Werkzeugleiste unter dem Blatt hat denselben Abstand wie die Drei-Schritte-Hilfe oberhalb des Blatts.

## [2.1.0] - 2026-11-10

### Added

- Striktes Config-Format Version 5 für KI-erzeugte Dateien mit öffentlichem JSON Schema, minimalem und vollständigem Beispiel.
- Repository-Skill mit Tutorial für die Erstellung, Prüfung und Weiterbearbeitung von Config-Dateien.
- Lokalisierte Importdiagnosen mit Feldpfad, Fehlercode und kopierbarer Fehlerausgabe.
- Lokalisierte Unterstützen-Seite, Speicher-/Wiederherstellungshinweise und präzisierte Exportgrenzen.
- Übersetzungsprüfung, Node-26-Fixierung, CI-Workflow und Regressionstests für Persistenz, PDF-Geometrie und Browserabläufe.

### Fixed

- PDF-Schriften werden vollständig eingebettet, damit Apple PDFKit und iPadOS alle unterstützten Zeichen darstellen.
- DOCX-Feedbacklinien behalten in Apple Quick Look ihre volle Breite.

- Table layout für numerische Skalen mit vielen Optionen korrigiert, sodass die Kriterium-Spalte nicht mehr unleserlich schmal wird.
- Ungültige Autosave-Daten bleiben als herunterladbare Originaldaten erhalten; Eingabe-, Import- und Wiederherstellungsgrenzen sind vereinheitlicht.
- Reservierte, unsichere und kollidierende Import-IDs werden vor der Zustandsübernahme abgelehnt.
- PDF-Exporte verwenden einen gemeinsamen Renderer mit lokaler Unicode-Schrift und Seitenumbrüchen innerhalb langer Kriterien, Titel und Auswertungen.
- DOCX und ODT erzeugen auch bei direkten Aufrufen mit unzulässigen Steuerzeichen gültiges XML.
- Tastaturfokus und Hinzufügefelder bleiben bei Editoraktualisierungen konsistent; Gewichtsprüfungen verwenden ausschließlich exportierte Kategorien.
- Undo gruppiert Texteingaben und hält höchstens 100 Aktionen; unveränderte Daten werden zwischen früheren Zuständen geteilt.
- Exportparameter werden vor asynchronem Laden gemeinsam erfasst; abgelaufene Exporte entsperren keine später gestarteten Operationen.
- Markdown-Rendering blockiert nicht mehr bei eingerückten Überschriften oder leeren Markern.
- Sichere Paketstände aktualisiert und ungenutztes jsPDF entfernt. Ein ungepatchter niedriger Build-Befund bleibt transparent dokumentiert.

## [2.0.0] - 2026-06-27

### Added

- Mehrsprachige Oberfläche und lokalisierte Inhaltsdaten für Deutsch, Englisch, Französisch, Spanisch und Niederländisch.
- Sprachumschalter mit gespeicherter Browser-Präferenz und relokalisierten Standard-Kopffeldern.
- 8 allgemeine Bewertungskategorien mit 40 Kriterien.
- 6 Produktformat-Gruppen mit 33 Formaten und 211 produktspezifischen Kriterien.
- 7 Skalentypen: verbale Skala, Punkte, Emoji-Skalen, Ampel, Prozent und Ja/Nein.
- Neue Bewertungskategorie „Sprachgebrauch“ mit zugehörigen Kriterien.
- Eigene Kategorien, umbenennbare Kategorien und Masseneingabe eigener Kriterien.
- Standard-Skala für neue Kategorien sowie individuelle Skalen und numerische Wertebereiche pro Kategorie.
- Ausfüllbares PDF mit Formularfeldern als zusätzlicher Export.
- Auswertungsübersicht für gewichtete Kategorien in Vorschau, PDF, ausfüllbarem PDF, DOCX, XLSX und ODT.
- Warnung beim Export, wenn konfigurierte Kategoriegewichtungen nicht 100 % ergeben.
- Versionierter JSON-Import mit Migration älterer Konfigurationen und Schutzgrenzen für Dateigröße, Strukturkomplexität und Eintragsmengen.
- Mobile Bearbeiten-/Vorschau-/Export-Navigation und Fit-to-width-A4-Vorschau.
- Live-Deploy-Verifikation für aktuelle Assets, Content-JSON, PWA-Dateien und Security-Header.
- Browser-Regressionstests für 320px-Mobile-Layout, Touch-Zielgrößen und Fit-to-width-Vorschau.

### Changed

- Generator-Oberfläche auf den Release-Workflow ausgerichtet: linke Konfiguration, rechte A4-Vorschau, mobile Tab-Navigation.
- Exportdateien verwenden lokalisierte Dateinamen, Tabellenbeschriftungen und Skalenbezeichnungen.
- XLSX-Export schützt tabellarische Zellwerte vor Formel-Präfixen.
- PWA- und Content-Dateien werden mit revalidierbaren Cache-Headern ausgeliefert; fingerprinted Assets bleiben immutable.
- Kleinere Formatkorrekturen an Inhalten und Darstellung.
- Mobile Darstellung der Titelwahl, Touch-Ziele, Fußzeilenlinks und A4-Vorschau verbessert.
- README um Live-Release-Prüfung mit `npm run verify:live` ergänzt.

### Fixed

- Mobile Sprachwahl bleibt erreichbar.
- Footer-Links, ARIA-Beschriftungen, Ampelskala und XLSX-Textbausteine sind in den unterstützten UI-Sprachen lokalisiert.
- Importfehler ersetzen keine vorhandene Konfiguration.
- DOCX-, XLSX-, ODT-, PDF- und ausfüllbarer-PDF-Export übernehmen Kopfdaten, Fußzeile, Skalenmodus und Gewichtungen konsistenter.
- Titeloptionen werden auf sehr schmalen deutschen Mobile-Viewports nicht mehr abgeschnitten.
- Die mobile Vorschau erzwingt keinen horizontalen A4-Scroll mehr als Standardansicht.
- Skalenoptionen in der A4-Vorschau bleiben horizontal einer Item-Zeile zugeordnet.

## [1.0.0] - 2026-05-30

### Added

- Browserbasierter Generator für Feedback- und Bewertungsbögen ohne Backend.
- Auswahl allgemeiner Kriterien sowie produktspezifischer Kriterien für unterschiedliche Arbeits- und Prüfungsformate.
- Eigene Kriterien innerhalb bestehender Kategorien.
- Konfigurierbare verbale und numerische Bewertungsskalen pro Kategorie.
- Anpassbare Wertebereiche für numerische Skalen.
- Frei konfigurierbare Kopffelder, Dokumenttitel und Fußzeilenelemente.
- Papiernahe Live-Vorschau als Feedbackbogen oder Checkliste.
- Sortierung von Kopffeldern, Kategorien und Kriterien per Drag-and-drop und Tastatur.
- Undo, Redo und Zurücksetzen der aktuellen Konfiguration.
- Automatische lokale Speicherung im Browser.
- Versionierter Import und Export der Konfiguration als JSON einschließlich Migration älterer Konfigurationen.
- Export als PDF, DOCX, XLSX und ODT.
- Inhaltsseiten für Hilfe, Projektinformationen, Datenschutz und Impressum.
- Tastaturkürzel, sichtbare Fokusführung, Statusmeldungen für Screenreader und Berücksichtigung reduzierter Bewegungen.
- Automatisierte Tests, Typprüfung, Linting und Validierung der Inhaltsdateien.
- Automatisierte Bereitstellung als statische Webanwendung.

### Changed

- Umbenennung und Neugestaltung vom „Bewertungsbaukasten“ zum „Feedbackbogen-Generator“.
- Überarbeitung der Oberfläche zu einem zweigeteilten Generator mit Konfiguration und Druckvorschau.
- Umstellung der Inhaltsquellen von YAML auf validierte JSON-Dateien.
- Vereinheitlichung von Vorschau und Dokumentexporten.
- Verbesserte mobile Darstellung und Navigation.

### Fixed

- Darstellungsprobleme der Fußzeile auf mobilen Geräten.
- Abweichende Ausrichtung von Vorschau und Export.
- Fehlerhafte Icon-Pfade und uneinheitliche Checkbox-Ausrichtung.
- Fehler beim Laden des Vite-Einstiegspunkts und bei der Inhaltsvalidierung.

## Frühe Entwicklung - 2025-09-10

### Added

- Erster Prototyp als vollständig clientseitige Vite- und TypeScript-Anwendung.
- YAML-basierte Kriterien und Skalen.
- Lokale Speicherung sowie Import und Export der Konfiguration.
- Erste Dokumentexporte und GitHub-Pages-Deployment.

[Unreleased]: https://github.com/ChristianHaake/Feedbackbogen-Generator/compare/2.2.0...master
[2.2.0]: https://github.com/ChristianHaake/Feedbackbogen-Generator/compare/2.1.0...2.2.0
[2.1.0]: https://github.com/ChristianHaake/Feedbackbogen-Generator/compare/2.0...2.1.0
[2.0.0]: https://github.com/ChristianHaake/Feedbackbogen-Generator/compare/afb47c5...2.0
[1.0.0]: https://github.com/ChristianHaake/Feedbackbogen-Generator/tree/afb47c5
