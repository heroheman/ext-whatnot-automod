# Aufbau

## Dateien

| Datei | Aufgabe |
| --- | --- |
| [`entrypoints/content.ts`](../entrypoints/content.ts) | Die Rotation. Hält den gesamten Laufzeitzustand und schreibt in den Chat. |
| [`entrypoints/popup/`](../entrypoints/popup/) | Oberfläche. Hält selbst keinen Zustand, fragt den beim Content-Script ab. |
| [`entrypoints/background.ts`](../entrypoints/background.ts) | Badge am Icon und das Tastenkürzel. Sonst nichts. |
| [`utils/settings.ts`](../utils/settings.ts) | Einstellungen und das Start-Payload, geteilt von Popup und Background. |
| [`utils/chat-skin.ts`](../utils/chat-skin.ts) | Lesbarkeits-CSS für den Whatnot-Chat, unabhängig von der Rotation. |

## Warum der Zustand im Content-Script liegt

Die harte Anforderung lautet: Die Rotation endet in dem Moment, in dem die Seite
verlassen wird. Ein Timer im Background-Service-Worker oder in `chrome.alarms` würde
genau das nicht tun — er überlebt Tabwechsel, Navigation und das Ende der Show.

Deshalb liegt alles im Content-Script: Nachrichtenliste, Index, nächster Zeitpunkt,
Not-Aus-Frist. Stirbt die Seite, stirbt der Zustand mit ihr. Es gibt keinen Pfad, auf
dem etwas weiterläuft.

Konsequenz: Das Popup ist eine reine Ansicht. Es fragt alle 500 ms per
`tabs.sendMessage` nach dem Status und zeigt an, was zurückkommt. Kommt nichts zurück,
ist kein Content-Script da — genau daran erkennt es auch, ob überhaupt eine Streamseite
offen ist. `tab.url` wäre dafür naheliegender, bräuchte in MV3 aber eine echte
Host-Permission; `content_scripts.matches` reicht dafür nicht.

## Abbruchbedingungen

Vier Mechanismen, absichtlich redundant:

1. `pagehide` — Tab geschlossen oder echter Seitenwechsel
2. Navigation API: `navigate`, wenn `event.destination.url` von der Start-URL abweicht.
   Deckt SPA-Routing ab, insbesondere einen Raid am Showende.
3. Der 500-ms-Takt prüft bei jedem Durchlauf `location.href` und ob das Chat-Eingabefeld
   noch im DOM ist.
4. Das Not-Aus-Limit aus den Einstellungen.

Punkt 3 ist der Fallback, falls die Navigation API fehlt oder ein Wechsel an ihr
vorbeigeht; die Verzögerung beträgt dann höchstens eine halbe Sekunde.

Zusätzlich überspringt der Takt eine Runde und wartet 10 Sekunden, wenn im Chatfeld
bereits Text steht. Sonst würde die Rotation einen angefangenen Entwurf überschreiben.

## Nachrichten

Popup → Content-Script, immer per `tabs.sendMessage`, Antwort ist stets der volle
Status:

| Typ | Wirkung |
| --- | --- |
| `status` | nur abfragen |
| `start` | mit `messages`, `intervalMs`, `maxMs`, `repeat`, `random` |
| `stop` | anhalten |
| `toggle` | gleiche Felder wie `start`; läuft etwas, wird gestoppt |
| `sendOne` | mit `text`, einmalig sofort senden |

Content-Script → Background: `{ type: 'badge', on }`. Der Background setzt das Badge
pro Tab und räumt es bei `tabs.onUpdated` mit Status `loading` wieder ab.

Das Tastenkürzel läuft über den Background, weil `commands` nur dort ankommt: Er liest
die Einstellungen aus `storage.local`, baut dasselbe Payload wie das Popup und schickt
ein `toggle` an den aktiven Tab.

## Speicher

Alles in `storage.local`, siehe `DEFAULTS` in [`utils/settings.ts`](../utils/settings.ts):

| Schlüssel | Bedeutung |
| --- | --- |
| `text` | Nachrichten, eine pro Zeile |
| `intervalMin` | Abstand in Minuten |
| `maxMin` | Not-Aus-Laufzeit in Minuten, `0` = aus |
| `repeat` | Liste nach dem letzten Eintrag von vorn |
| `random` | zufällige Reihenfolge |
| `skin` | Chat-Optik an |

Gespeichert wird nur, was die Oberfläche beim nächsten Öffnen wieder zeigen soll. Ob die
Rotation läuft, steht bewusst **nicht** hier — das wäre Zustand, der einen
Seitenwechsel überlebt.

Die Chat-Optik hört direkt auf `storage.onChanged` und braucht deshalb keine Nachricht
vom Popup. Ein Haken wirkt sofort in allen offenen Whatnot-Tabs.

## Berechtigungen

Nur `storage` und das Tastenkürzel. Host-Zugriff ergibt sich aus
`content_scripts.matches` und beschränkt sich auf `https://www.whatnot.com/*/live/*` —
das Muster trifft sowohl `/de-DE/live/<id>` als auch `/de-DE/dashboard/live/<id>`.
