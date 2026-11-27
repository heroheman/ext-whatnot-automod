/**
 * Lesbarkeit im Whatnot-Chat: Beitritts-Meldungen treten zurück, versteckte
 * Nachrichten werden als solche erkennbar. Reines CSS plus ein Marker-Attribut,
 * weil CSS nicht auf Text matchen kann.
 */
const MESSAGE =
  '[data-testid="chat-message"], [data-testid="seller-live-chat-message"]';

// Im textContent der ganzen Nachricht kleben Name und Text zusammen
// ("builderct26ist beigetreten"), deshalb auf Blattknoten prüfen.
const JOIN = /^(ist beigetreten|joined)\b/i;

const isJoin = (el: Element) =>
  [...el.querySelectorAll('*')].some(
    (n) => n.children.length === 0 && JOIN.test((n.textContent ?? '').trim()),
  );

// Die Marker-Attribute setzen wir selbst und nur auf echte Nachrichten-Knoten,
// deshalb braucht das CSS keinen Testid-Präfix. Mit Präfix hing das Attribut
// wegen des Kommas nur am zweiten Selektor und die erste Hälfte traf alles.
const CSS = `
[data-automod-join] {
  padding-top: 1px !important;
  padding-bottom: 1px !important;
  opacity: 0.45;
}
[data-automod-join] > :first-child {
  width: 15px !important;
  height: 15px !important;
  min-width: 15px !important;
  flex: none !important;
}
[data-automod-join] > :first-child * {
  width: 100% !important;
  height: 100% !important;
  min-width: 0 !important;
  font-size: 8px !important;
  line-height: 15px !important;
}
[data-automod-join] > :last-child {
  flex-direction: row !important;
  align-items: baseline !important;
  gap: 5px !important;
  overflow: hidden !important;
  white-space: nowrap !important;
}
[data-automod-join] * {
  font-size: 11px !important;
  font-weight: 400 !important;
  text-shadow: none !important;
}

/* Versteckte bzw. stummgeschaltete Nachrichten: gestrichelt plus Tönung,
   aus currentColor gemischt, damit es auf hellem und dunklem Chat sitzt. */
[data-automod-muted] {
  background: color-mix(in oklab, currentColor 9%, transparent) !important;
  border-style: dashed !important;
  border-color: color-mix(in oklab, currentColor 30%, transparent) !important;
}
`;

export function applyChatSkin() {
  const style = document.createElement('style');
  style.textContent = CSS;

  const mark = () => {
    for (const el of document.querySelectorAll<HTMLElement>(MESSAGE)) {
      // Virtuoso recycelt Knoten, deshalb jedes Mal neu bewerten.
      el.toggleAttribute('data-automod-join', isJoin(el));
      el.toggleAttribute('data-automod-muted', el.className.includes('border-dashed'));
    }
  };

  let queued = false;
  const observer = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      mark();
    });
  });

  return {
    on() {
      document.head.append(style);
      mark();
      // Nur childList: unsere eigenen Attribute lösen so keine Schleife aus.
      observer.observe(document.body, { childList: true, subtree: true });
    },
    off() {
      observer.disconnect();
      style.remove();
      for (const el of document.querySelectorAll(MESSAGE)) {
        el.removeAttribute('data-automod-join');
        el.removeAttribute('data-automod-muted');
      }
    },
  };
}
