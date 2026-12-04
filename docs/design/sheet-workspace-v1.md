# Blattzentrierter Arbeitsbereich – Entwurf 1

Stand: 28. November 2026. Dieser Entwurf beschreibt die nächste UI-Runde; er ist noch keine Implementierung oder Releasefreigabe.

## Klickdummy

Der [interaktive Klickdummy](./sheet-workspace-v1-demo.html) zeigt die geplante Blattbedienung mit einem Beispielbogen. Die Auswahl lädt die vollständigen deutschen Bewertungsbereiche, Produktformate und Kriterien aus den vorhandenen statischen Inhaltsdateien. Projektdateien werden weder geladen noch gespeichert; Exportformate zeigen nur den vorgesehenen Bedienweg. Ein Neuladen setzt den Dummy zurück.

## Leitidee

Das Blatt bleibt die einzige inhaltliche Arbeitsfläche. Globale Dateiaktionen werden im Kopf unter „Projekt“ gesammelt. Rückgängig/Wiederholen, der Umschalter „Vorschau/Bearbeiten“ und Export liegen in einer kleinen Leiste direkt **unterhalb der A4-Seite**. Die Leiste verdeckt keinen Blattinhalt und wird beim Drucken ausgeblendet.

In der Bearbeitung sind Blattinnenabstände verdichtet. Ein einzelner Knopf am Ende der Blöcke öffnet zuerst die Wahl zwischen Bewertungsbereich und Produkt. Neue Blöcke erscheinen am Ende und lassen sich per Ziehen umsortieren. Die Vorschau zeigt weiter das A4-Seitenlayout. Beide Ansichten nutzen denselben Blattinhalt.
Blocktitel und Skala teilen sich eine Kopfzeile. In der Vorschau steht die Fußzeile am unteren Blattrand, solange der Inhalt auf eine Seite passt.

## Anordnung

| Bisher im gezeigten Stand | Entwurf |
| --- | --- |
| Fünf gleichwertige Symbole oberhalb des Blatts | „Projekt“ bündelt Öffnen, Config herunterladen und Zurücksetzen. Rückgängig und Wiederholen bleiben direkt sichtbar. |
| Export am rechten Rand der oberen Aktionsleiste | „Exportieren“ als einzige orange Aktion in der unteren Leiste. Die Formate öffnen nach oben. |
| Das sichtbare Blatt enthält immer Bearbeitungselemente | „Vorschau“ blendet Einfüge-, Bearbeiten- und Verschiebeaktionen aus. Der Knopf heißt danach „Bearbeiten“ und führt zum selben Blattzustand zurück. |
| Titel, Kopfdaten, Fußzeile und Standardskala in einer dauerhaften rechten Leiste | Titel direkt auf dem Blatt. „Kopfdaten bearbeiten“ und „Fußzeile bearbeiten“ stehen auf breiten Ansichten rechts neben der jeweiligen Zeile und öffnen den Dokumentdialog. Die Standardskala liegt dort unter „Vorgabe für neue Bereiche“. |
| Blockeinstellungen in der rechten Leiste | Blocktitel und Kriterien direkt auf dem Blatt; „Bearbeiten“ steht auf breiten Ansichten rechts neben dem Block. Ziehgriffe links neben Block und Kriterium verschieben diese direkt im Blatt. Kriterien können auch in einen anderen Block wechseln. Fokussierte Ziehgriffe reagieren auf Pfeil hoch und runter. |

## Desktop

- Oben: Logo und Appname; daneben „Projekt“. Sprachwahl und Blattmodus bleiben rechts.
- Mitte: A4-Blatt ohne Seitenleiste. „Block hinzufügen“ steht einmal unter den vorhandenen Blöcken.
- Unten mittig im Arbeitsbereich: eine kompakte Leiste mit Rückgängig, Wiederholen, Vorschau/Bearbeiten und Exportieren. Sie steht auf der grauen Arbeitsfläche, nicht auf dem Blatt.
- Der Exportdialog listet Druck-PDF, ausfüllbares PDF, DOCX, XLSX und ODT mit ausgeschriebenen Namen. Öffnung nach oben, Schließen per Escape und außerhalb per Klick.

## Mobil

- Nur eine Arbeitsansicht. Das Blatt füllt die verfügbare Breite; große Eingaben erfolgen in Dialogen, nicht in winzigen A4-Feldern.
- „Projekt“ sitzt im Kopf. Die untere Aktionsleiste bietet „Rückgängig“, „Wiederholen“, „Vorschau/Bearbeiten“ und „Export“. „Block hinzufügen“ bleibt am Blatt und muss trotz Skalierung mindestens 44 × 44 CSS-Pixel treffen.
- „Mit Skalen/Nur Checkliste“ bleibt als eigener Ansichtsmodus direkt unter dem Kopf sichtbar; er ist unabhängig vom Umschalter „Vorschau/Bearbeiten“.
- Die Leiste berücksichtigt die Safe Area. Das Blatt erhält unten Abstand, sodass die Leiste weder Felder noch den letzten Block verdeckt.

## Dialoge und Zustände

1. Klick auf Blattkopf, Blattfuß oder Block öffnet den passenden Dialog mit Überschrift und sichtbarem Schließen-Knopf. Nach Schließen kehrt der Fokus zum Auslöser zurück.
2. „Block hinzufügen“ fragt zuerst nach Bewertungsbereich oder Produkt. Die Produktauswahl zeigt auf breiten Ansichten drei Spalten: Produktgruppen, Formate sowie Kriterien mit Skala und Gewichtung. Ein Formatwechsel bleibt im selben Dialog. Auf schmalen Ansichten stehen die Gruppen als horizontal wählbare Leiste über den Formaten; nach der Formatwahl erscheint die Kriterienansicht mit Rückweg zur Liste. Die Suche durchsucht alle Gruppen.
3. Dateiaktionen erhalten ausgeschriebene Beschriftungen. „Zurücksetzen“ bleibt nur nach Bestätigung möglich.
4. Solange Inhaltsdaten fehlen, zeigt die Produktauswahl eine konkrete Ladefehlermeldung und eine Wiederholen-Aktion. Eine leere Trefferliste erscheint nur nach einer erfolglosen Suche.
5. Lokale Speicherung erhält einen kurzen Status in der Kopfzeile. Fehlgeschlagene Speicherung wird dort deutlich gemeldet.
6. Menüs und Dialoge dürfen gleichzeitig nur einmal offen sein. Sprachwechsel erhält Blattinhalt und aktiven Kontext.
7. Der Vorschauwechsel verändert weder Auswahl noch Scrollposition. Er ist ein Ansichtswechsel, kein Exportmodus. Die Einstellung „Mit Skalen/Nur Checkliste“ wirkt in beiden Ansichten gleich. Bei Vorschau ist `aria-pressed` gesetzt; der Rückweg ist als „Bearbeiten“ beschriftet.

## Nächste Entwurfsprüfung

- Desktop 1440 und 768 CSS-Pixel, Mobil 390 und 320 CSS-Pixel; tatsächlicher 200-%-Zoom.
- Leerer Bogen, langer Mischbogen und ein mehrseitiger Bogen.
- Tastaturweg: Projektmenü, Undo/Redo, Vorschau/Bearbeiten, Blockdialog, Exportdialog, Escape und Fokus-Rückkehr.
- Druckansicht enthält weder Blattaktionen noch untere Leiste.
- Mit echtem Katalog prüfen; der alte lokale PWA-Stand mit leerem Produktkatalog ist kein geeigneter UI-Prüfstand.
