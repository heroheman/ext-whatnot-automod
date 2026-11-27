# Whatnots Chat von außen

Alles hier ist am laufenden DOM abgelesen, Stand November 2026. Es gibt keine
öffentliche API und keine Zusagen. Wenn die Extension plötzlich nicht mehr tut, ist
dieses Dokument die Checkliste.

## Zwei Seiten, zwei Implementierungen

Die Zuschauerseite und das Verkäufer-Dashboard sind unterschiedliche Komponenten mit
unterschiedlichem Verhalten. Beide müssen getrennt getestet werden.

| | Zuschauer (`/live/<id>`) | Dashboard (`/dashboard/live/<id>`) |
| --- | --- | --- |
| Eingabefeld | `input[data-testid="chat-input"]` | `input[data-wn-action="seller_live.chat.input"]` |
| Nachricht | `[data-testid="chat-message"]` | `[data-testid="seller-live-chat-message"]` |
| Absenden | `<form>` mit `onSubmit`, kein Button | dito |
| Befehl übernehmen | passiert beim Tippen von selbst | muss mit `Tab` aus einer Liste bestätigt werden |

## Das Eingabefeld ist React-controlled

`el.value = 'text'` allein bewirkt nichts — React überschreibt es beim nächsten Render.
Nötig ist der native Setter plus ein `input`-Event, damit Reacts `onChange` feuert:

```js
Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, text);
el.dispatchEvent(new Event('input', { bubbles: true }));
```

Abgeschickt wird mit `form.requestSubmit()`. Ein per `dispatchEvent` erzeugtes
`keydown` mit `Enter` löst **kein** natives Formular-Submit aus — synthetische Events
haben keine Default-Action. Auf der Zuschauerseite hängt am `keydown` aber ein eigener
Handler, der submittet; deshalb schickt die Extension erst Enter und ruft
`requestSubmit()` nur, wenn danach noch Text im Feld steht.

## Slash-Befehle: zweistufig eintippen

Das war der hartnäckigste Fehler. Wird `"/announce Text"` in einem Rutsch gesetzt,
erkennt Whatnot den Befehl **nicht** und postet `/announce Text` wörtlich in den Chat.

Der Grund steht im `onChange` der Zuschauerseite:

```js
e => { ... tj(e.target.value, e.target.selectionStart || 0) }
```

Der Parser bekommt Wert **und Cursorposition**. Er erkennt einen Befehl nur, wenn der
Cursor im Befehls-Token steht. Bei der kompletten Zeile sitzt der Cursor hinter dem
Fließtext, also kein Treffer. Ohne Fokus ist `selectionStart` sogar 0.

Richtig ist deshalb:

1. `el.focus()`
2. nur das Token setzen, etwa `/announce`, Cursor ans Ende per `setSelectionRange`
3. **warten** (200 ms), damit React rendert
4. steht das Token danach noch im Feld, ist es das Dashboard → `Tab` drücken, das
   übernimmt den Eintrag aus der Vorschlagsliste
5. den Resttext setzen
6. Enter, dann `requestSubmit()` falls nötig

Woran man erkennt, dass es geklappt hat:

| | Zuschauer | Dashboard |
| --- | --- | --- |
| nach Schritt 2–4 | Feld **leer**, daneben ein Chip `/announce` | Feld enthält `"/announce "` |
| nach dem Absenden | Nachricht ohne `/announce` im Text | dito, Nachricht mit Rahmen |

Ein Announcement erkennt man im DOM am Rahmen auf dem Nachrichten-Container
(`rounded-8 border-1 border-neutral-300`). Eine normale Nachricht hat ihn nicht. Das
ist der verlässlichste Test, ob der Befehl wirklich gegriffen hat — der reine Text
sieht in beiden Fällen gleich aus.

Dasselbe Problem trifft übrigens Menschen: Wer die Zeile ins Chatfeld **einfügt**,
statt sie zu tippen, bekommt ebenfalls den rohen Text.

## Nachrichten im Chat

Aufbau einer Nachricht, auf beiden Seiten gleich:

```
div[data-testid="chat-message" | "seller-live-chat-message"]
  ├─ erstes Kind: Avatar (Zuschauer <a>, Dashboard <button>)
  └─ letztes Kind: Spalte mit Name und Text
```

- **Versteckte oder stummgeschaltete Nachricht**: die Klasse `border-dashed` steckt am
  Nachrichten-Container.
- **Beitritts-Meldung**: nur am Text erkennbar. Im `textContent` des Containers kleben
  Name und Text aneinander (`"builderct26ist beigetreten"`), ein `\bist` greift
  deshalb nicht. Die Extension prüft stattdessen die Blattknoten auf
  `/^(ist beigetreten|joined)\b/i`.

CSS kann nicht auf Text matchen, darum setzt ein `MutationObserver` die Attribute
`data-automod-join` und `data-automod-muted` und das Stylesheet hängt nur daran. Die
Liste ist virtualisiert (Virtuoso recycelt Knoten), deshalb wird bei jedem Durchlauf
neu bewertet statt einmalig markiert.

Eine Falle am Rande: Der Selektor im Stylesheet darf **keine** Komma-Liste als Präfix
tragen. `${A}, ${B}[data-automod-join]` bindet das Attribut nur an `B` und `A` trifft
dann jede Nachricht. Genau deshalb stehen im CSS nur die Marker-Attribute.

## Beim Debuggen

Die Handler lassen sich im Browser auslesen:

```js
const el = document.querySelector('[data-testid="chat-input"]');
const props = el[Object.keys(el).find(k => k.startsWith('__reactProps'))];
String(props.onKeyDown);
```

Das Ergebnis ist minifiziert, aber Struktur und Reihenfolge der Fälle sind erkennbar —
so wurden `tj(value, selectionStart)` und die Tab-Auswahl gefunden.
