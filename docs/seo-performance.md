# Mobiler SEO-Performance-Stand

Lokale Messung am 3. Dezember 2026 mit `npm run measure:mobile`: drei Chromium-Läufe bei 390 × 844 Pixeln, vierfach gedrosselter CPU, 150 ms Netzwerklatenz und 1,6 Mbit/s Download.

| Kennzahl | Median |
| --- | ---: |
| Largest Contentful Paint | 520 ms |
| Cumulative Layout Shift | 0,019 |
| Längstes beobachtetes Eingabeereignis | 80 ms |

Das letzte Ereignis ist nur eine lokale Annäherung und **kein** Interaction to Next Paint aus Felddaten. Die Werte hängen vom Testrechner und dem lokalen Server ab. Nach Veröffentlichung sind mobile LCP-, INP- und CLS-Felddaten sowie Indexabdeckung, Suchanfragen und Klicks in der Search Console als Ausgangswert zu erfassen und über mehrere Wochen zu vergleichen. Die öffentliche PageSpeed-API antwortete am Messtag mit einem Quotenfehler (HTTP 429); daraus wurde kein Wert abgeleitet.

## Search-Console-Ausgangswert vor dem Produktionsrelease

Am 4. Dezember 2026 zeigte die Search Console für `https://fbg.haak3.de/` im ausgewählten Zeitraum **3 Monate** 1 Klick, 2 Impressionen, 50 % CTR und eine durchschnittliche Position von 8. Der Leistungsbericht war bei der Ablesung vor 3,5 Stunden aktualisiert worden. Der Indexierungsbericht (Stand 30. November 2026) zeigte 6 indexierte und 0 nicht indexierte Seiten. Unter „Eingereichte Sitemaps“ standen 0 Einträge.

Das ist ein Ausgangswert des bisherigen Produktionsstands. Der SEO-Build ist auf `stage` geprüft, aber noch nicht auf `fbg.haak3.de` veröffentlicht. Nach dem Produktionsrelease sind die Sitemap-Einreichung, die Indexierung der neuen Sprachseiten und die Suchleistung erneut zu prüfen. Für mobile Core Web Vitals zeigte die Search Console zum Zeitpunkt der Ablesung keine Felddaten.
