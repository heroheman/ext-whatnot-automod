# Product

## Register

product

## Users

Ein einzelner Whatnot-Verkäufer, der seine eigene Live-Show moderiert, und derselbe
Mensch als Moderator in fremden Shows. Er ist währenddessen beschäftigt: Kamera,
Auktion, Chat, Versand. Das Popup wird in zwei Momenten geöffnet — vor der Show in
Ruhe, um die Nachrichtenliste zu tippen, und mitten in der laufenden Show für einen
kurzen Blick oder einen gezielten Klick. Beide Male steht links daneben das
nahezu schwarze Whatnot-Dashboard.

## Product Purpose

Wiederkehrende Mod-Nachrichten (`/announce`, `/hide`) in einem einstellbaren Intervall
in den Whatnot-Chat schicken, plus einzelne Nachrichten auf Klick. Erfolg heißt: die
Rotation läuft die ganze Show durch, ohne dass er daran denkt — und sie ist in dem
Moment aus, in dem er die Seite verlässt. Ein Bot, der nach dem Streamende
weiterredet, wäre ein Totalschaden für das Produkt.

## Brand Personality

Ruhig, verlässlich, unauffällig. Das Popup ist Werkzeug, nicht Oberfläche: Es soll
hinter der Aufgabe verschwinden und nur dann laut werden, wenn etwas läuft oder
schiefgeht. Keine Begrüßung, keine Erklärtexte, keine Feier über erfolgreiche
Aktionen.

## Anti-references

- Whatnots eigenes Gelb/Schwarz. Es würde so aussehen, als sei die Extension eine
  offizielle Whatnot-Funktion, und das ist sie nicht.
- Bot-/Automationstools, die mit Zahnrädern, Robotern und „Automation Engine" posieren.
- Graue Admin-Panels mit Einstellungs-Akkordeon für drei Felder.

## Design Principles

1. **Der Stopp ist das Feature.** Jeder Zustand muss auf einen Blick beantworten, ob
   gerade gesendet wird. Unsicherheit darüber ist der teuerste Fehler.
2. **Zwei Modi, ein Fenster.** Im Ruhezustand führt das Tippen, im Betrieb der Status.
   Kein Moduswechsel, den der Nutzer selbst anstoßen muss.
3. **Nichts verstecken.** Was gesendet wird und wann, steht sichtbar da. Keine
   Automatik, die er nicht im Fenster nachlesen kann.
4. **Vertippen darf nicht teuer sein.** Ein falsch eingegebenes Intervall darf den
   Chat nicht fluten.
5. **Keine Berechtigung, die nicht gebraucht wird.** Die Extension sieht nur
   Whatnot-Streamseiten.

## Accessibility & Inclusion

Ein Nutzer, bekannte Anforderungen: keine. Trotzdem Grundniveau halten — Kontrast
mindestens WCAG AA für Text und Statusfarben, jeder Zustand zusätzlich zur Farbe
durch Text oder Form erkennbar (der Live-Zustand steht ausgeschrieben da, nicht nur
als farbiger Punkt), sichtbarer Tastaturfokus, vollständige Bedienbarkeit per Tab,
und `prefers-reduced-motion` schaltet die Puls-Animation ab.
