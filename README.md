# Whatnot Automod

Chrome-Extension, die wiederkehrende Mod-Nachrichten (`/announce`, `/hide`) in einen
Whatnot-Livestream schickt — in einem einstellbaren Intervall oder einzeln auf Klick.
Funktioniert in fremden Shows, in denen man Moderator ist, und im eigenen
Verkäufer-Dashboard.

Gebaut mit [WXT](https://wxt.dev).

## Installieren

Der gebaute Stand liegt fertig in [`dist/chrome-mv3`](dist/chrome-mv3) im Repo, Node
oder pnpm braucht es dafür nicht.

1. Repo herunterladen: **Code → Download ZIP**, dann entpacken (oder `git clone`).
2. In Chrome `chrome://extensions` öffnen und oben rechts den **Entwicklermodus**
   einschalten.
3. **Entpackte Erweiterung laden** klicken und den Ordner `dist/chrome-mv3` auswählen.
4. Eine bereits offene Whatnot-Streamseite einmal neu laden, damit das Content-Script
   hineinkommt.

Fertig. Das Icon erscheint in der Symbolleiste und ist auf Streamseiten bedienbar.

### Selbst bauen

```bash
pnpm install
pnpm build
```

Landet ebenfalls in `dist/chrome-mv3`. Danach genügt der Reload-Pfeil auf der
Extension-Karte.

`pnpm dev` startet eine eigene Chrome-Instanz mit Auto-Reload. Praktisch zum
Entwickeln, aber dort ist man nicht bei Whatnot angemeldet.

## Bedienen

Das Popup öffnet sich nur sinnvoll auf einer Streamseite:

| Seite | URL |
| --- | --- |
| Fremder Stream | `whatnot.com/<locale>/live/<id>` |
| Eigene Show | `whatnot.com/<locale>/dashboard/live/<id>` |

In der Kopfzeile steht, ob es die eigene oder eine fremde Show ist — dort landen die
Nachrichten.

- **Nachrichten**: eine pro Zeile. Leerzeilen werden ignoriert.
- **alle _n_ Min**: Abstand zwischen zwei Nachrichten. Streut zufällig um ±20 % und
  fällt nie unter 20 Sekunden, auch nicht bei einem Vertipper.
- **Not-Aus nach _n_ Min**: harte Laufzeitgrenze. `0` schaltet sie ab.
- **wiederholen**: nach der letzten Zeile beginnt die Liste von vorn. Ohne Haken endet
  die Rotation dort.
- **zufällig**: zieht jedes Mal eine andere zufällige Zeile, nie zweimal dieselbe
  hintereinander, und läuft endlos.
- **Einzeln senden**: jede Zeile als Knopf, ein Klick schickt sie sofort.
- **Chat aufräumen**: Beitritts-Meldungen werden einzeilig und blass, versteckte
  Nachrichten bekommen einen getönten Hintergrund. Wirkt sofort und unabhängig von der
  Rotation.

<kbd>Alt</kbd> + <kbd>Umschalt</kbd> + <kbd>W</kbd> startet und stoppt auch ohne
geöffnetes Popup. Läuft die Rotation, trägt das Extension-Icon ein `ON`-Badge.

### Wann es von selbst aufhört

Das ist die wichtigste Eigenschaft der Extension, deshalb hängt sie an vier
unabhängigen Mechanismen:

1. `pagehide`, also Tab zu oder echter Seitenwechsel
2. Navigation API, sobald die Ziel-URL von der Startseite abweicht — das deckt einen
   Raid am Showende ab
3. der 500-ms-Takt prüft `location.href` und ob das Chatfeld noch existiert
4. das Not-Aus-Limit

Der Zustand lebt ausschließlich im Content-Script der jeweiligen Seite. Es gibt nichts,
was einen Seitenwechsel überdauern könnte.

## Entwickeln

```bash
pnpm compile
```

`dist/` ist eingecheckt, damit niemand bauen muss. Code-Änderungen gehören deshalb
zusammen mit einem frischen `pnpm build` in denselben Commit — sonst liegt im Repo eine
Extension, die nicht zum Quelltext passt.

Hintergrundwissen zum Aufbau und zu Whatnots Chat-Interna steht in
[docs/](docs/architecture.md). [PRODUCT.md](PRODUCT.md) hält fest, für wen und wofür das
Ding gebaut ist.

### Commits

[Conventional Commits](https://www.conventionalcommits.org/de/v1.0.0/), Beschreibung auf
Deutsch:

```
<typ>[optionaler bereich]: <beschreibung>
```

Benutzte Typen: `feat`, `fix`, `docs`, `refactor`, `style`, `test`, `chore`.
Beispiele aus diesem Projekt:

```
fix(content): Slash-Befehle zweistufig eintippen
docs: Whatnot-Chat-Interna festhalten
```

Keine `Co-Authored-By`-Zeilen.

## Grenzen

Alles, was mit Whatnots Chat spricht, ist aus dem laufenden DOM abgeleitet — es gibt
keine öffentliche API und keine Zusagen. Ein Frontend-Update bei Whatnot kann die
Extension jederzeit brechen. Was dann zu prüfen ist, steht in
[docs/whatnot-chat.md](docs/whatnot-chat.md).
