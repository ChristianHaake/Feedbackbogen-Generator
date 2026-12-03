# Mobiler SEO-Performance-Stand

Lokale Messung am 3. Dezember 2026 mit `npm run measure:mobile`: drei Chromium-Läufe bei 390 × 844 Pixeln, vierfach gedrosselter CPU, 150 ms Netzwerklatenz und 1,6 Mbit/s Download.

| Kennzahl | Median |
| --- | ---: |
| Largest Contentful Paint | 520 ms |
| Cumulative Layout Shift | 0,019 |
| Längstes beobachtetes Eingabeereignis | 80 ms |

Das letzte Ereignis ist nur eine lokale Annäherung und **kein** Interaction to Next Paint aus Felddaten. Die Werte hängen vom Testrechner und dem lokalen Server ab. Nach Veröffentlichung sind mobile LCP-, INP- und CLS-Felddaten sowie Indexabdeckung, Suchanfragen und Klicks in der Search Console als Ausgangswert zu erfassen und über mehrere Wochen zu vergleichen. Die öffentliche PageSpeed-API antwortete am Messtag mit einem Quotenfehler (HTTP 429); daraus wurde kein Wert abgeleitet.
