# Hilfe

Hinweise zu Nutzung, Lizenz und Sicherung findest du unter [Hinweise zur Nutzung](/agb).

Mit dem Feedbackbogen-Generator erstellst du strukturierte Feedback- und Bewertungsbögen. Kriterien, Skalen und Kopfdaten lassen sich passend zur Aufgabe zusammenstellen. Die Vorschau aktualisiert sich automatisch.

## Schnellstart

### Kriterien auswählen

Unter „Bewertungskriterien“ findest du allgemeine Kriterien für unterschiedliche Lernprodukte und Arbeitsprozesse.

- Suche ein Kriterium und wähle es direkt in der Trefferliste aus.
- Alternativ kannst du eine Kategorie öffnen und dort Kriterien auswählen.
- Ergänze bei Bedarf eigene Kriterien.

Unter „Produktebene“ kannst du zusätzlich Kriterien für konkrete Formate auswählen, zum Beispiel Podcast, Präsentation oder Social-Media-Post.

### Titel und Kopfdaten festlegen

Wähle einen Titel für den Bogen. Unter „Kopfdaten“ kannst du Felder wie Name, Lerngruppe, Thema oder Datum anpassen und optional vorausfüllen.

### Skalen festlegen

Wähle eine Standard-Skala. Falls nötig, kannst du für einzelne Kategorien abweichende Skalen verwenden.

Wenn du Gewichtungen vergibst, zeigt der Bogen zusätzlich eine Auswertungsübersicht. Die Gewichtungen bilden den Rahmen für die spätere Bewertung; die eigentliche Bewertung wird im ausgedruckten oder exportierten Bogen eingetragen.

Für eine einfache Übersicht ohne Bewertungsskala wechselst du in der Vorschau zu „Nur Checkliste“.

### Reihenfolge anpassen

Im Bereich „Ausgewählt“ siehst du alle verwendeten Kriterien. Kategorien und Kriterien lassen sich per Drag-and-drop oder mit den Pfeiltasten verschieben. Die Reihenfolge wird direkt in Vorschau und Export übernommen.

### Vorschau prüfen und exportieren

Die Vorschau zeigt den fertigen Bogen. Für den Export stehen mehrere Formate bereit:

- PDF für Druck und Weitergabe
- Ausfüllbares PDF für die digitale Bewertung
- DOCX zur weiteren Bearbeitung
- XLSX für tabellarische Auswertung
- ODT zur weiteren Bearbeitung

## Konfiguration herunterladen und öffnen

Deine Änderungen werden automatisch lokal im Browser gespeichert. Es werden keine eingegebenen Inhalte an den Betreiber übertragen.

Mit „Config herunterladen“ lädst du deine Konfiguration als JSON-Datei herunter. Über „Config öffnen“ kannst du diese später wiederverwenden, weitergeben oder im normalen Editor weiterbearbeiten.

Auch ein externes KI-Werkzeug kann eine passende Config-Datei erzeugen. Lade diese anschließend über „Config öffnen“. Die Webapp prüft die Datei vollständig, bevor sie den aktuellen Arbeitsstand ersetzt. Eigene Inhalte müssen in der Datei ausdrücklich als `customItems` beziehungsweise `customCategories` definiert sein. Bei Fehlern bleibt die aktuelle Arbeit erhalten; über „Fehler kopieren“ kannst du die Diagnose zurück in das KI-Werkzeug übernehmen.

Enthält die Config eine andere Sprache, wechselt die Webapp beim Öffnen die Sprache und lädt neu. Eine dadurch ersetzte bestehende Konfiguration kann nicht über Undo wiederhergestellt werden; die Webapp weist vor der Übernahme ausdrücklich darauf hin.

Das Format, das JSON Schema und Beispiele sind öffentlich dokumentiert:
https://fbg.haak3.de/content/config/schema-v5.json

Die KI-Verarbeitung findet außerhalb dieser Webapp statt. Beim Öffnen einer Config werden keine Inhalte an den Betreiber oder einen KI-Dienst übertragen.

## Fachlicher Hintergrund

Transparente Kriterien helfen Lernenden, Anforderungen frühzeitig zu verstehen, Rückmeldungen nachzuvollziehen und eigene Lernprozesse zu reflektieren.

Der Generator unterstützt die systematische Zusammenstellung passender Kriterien für unterschiedliche Aufgaben, Produkte und Feedbacksituationen. Feedback wird dabei nicht nur als abschließende Bewertung verstanden, sondern als Bestandteil des Lern- und Entwicklungsprozesses.

Weiterführende Informationen:
https://haak3.de/2025/02/artikel/transparentes-und-systematisches-feedback/

## Eingabegrenzen und Wiederherstellung

Eine JSON-Konfiguration darf höchstens 5 MB enthalten. Ein Text darf höchstens 2.000 Zeichen lang sein. Bis zu 50 Kopffelder, 1.000 eigene oder ausgewählte Kriterien und 200 eigene Kategorien sind möglich. Zusätzliche Strukturgrenzen schützen vor zu komplexen Dateien. Abgelehnte Änderungen ersetzen den bisherigen Stand nicht.

Kann eine gespeicherte Konfiguration nicht sicher geladen werden, erscheint ein Hinweis mit einem Download der Originaldaten. Die automatische Speicherung bleibt pausiert. Lade zuerst diese Sicherung herunter. Importiere anschließend eine korrigierte Datei oder setze die Konfiguration ausdrücklich zurück. Lösche den Browserspeicher nicht vor der Sicherung.

Aufeinanderfolgende Texteingaben im selben Feld werden innerhalb einer Sekunde zu einer Undo-Aktion zusammengefasst. Es bleiben höchstens 100 Aktionen erhalten. Eine JSON-Datei ist die dauerhafte Sicherung.

## Grenzen der Exportformate

Der erste PDF-Export benötigt eine Onlineverbindung zum Laden der mitgelieferten Schriften. Danach werden sie für Offlineexporte zwischengespeichert. Die PDF-Schrift unterstützt erweitertes Latein, vereinfachtes Chinesisch und viele monochrome Emojis. Bei nicht unterstützten Zeichen benennt die Fehlermeldung eine Alternative: DOCX oder ODT.

XLSX enthält Kriterien, Skalen und Gewichtungen als tabellarische Auswertung. Für Dokumenttitel, Kopffelder, Fußzeilen oder das Checklistenlayout verwende PDF, DOCX oder ODT. PDFs sind nicht als vollständig für Screenreader getaggt ausgewiesen. DOCX und ODT bleiben editierbare Alternativen.

## Kontakt

- [Fehler melden](https://haak3.atlassian.net/jira/software/form/69a50efc-0474-445e-8f01-66eb6b747cc1)
- [Funktion vorschlagen](https://haak3.atlassian.net/jira/software/form/50d4fc51-bff4-4e21-b46e-8fd987b90d24)

Weitere Fragen und Anfragen zum Datenschutz: [apps@haak3.de](mailto:apps@haak3.de?subject=Feedbackbogen-Generator%20Feedback)
