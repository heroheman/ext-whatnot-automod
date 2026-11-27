import { browser } from '#imports';
import { applyChatSkin } from '@/utils/chat-skin';

// Viewer-Stream: input[data-testid="chat-input"]
// Eigener Stream (Dashboard): input[data-wn-action="seller_live.chat.input"]
const CHAT_INPUT =
  'input[data-testid="chat-input"], input[data-wn-action="seller_live.chat.input"]';

const MIN_GAP_MS = 20_000; // Schutz vor vertipptem Intervall.
const JITTER = 0.2; // ±20 %, damit die Rotation keinen Maschinentakt hat.
const SETTLE_MS = 200; // Zeit für Whatnots Befehlserkennung nach dem Tippen.
const COMMIT_MS = 150; // Zeit für die Enter-Auswahl der Befehlsliste.
const DRAFT_RETRY_MS = 10_000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const setNativeValue = (el: HTMLInputElement, value: string) =>
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(
    el,
    value,
  );

const pressKey = (el: HTMLElement, key: string, keyCode: number) => {
  for (const type of ['keydown', 'keyup']) {
    el.dispatchEvent(
      new KeyboardEvent(type, {
        key,
        code: key,
        keyCode,
        which: keyCode,
        bubbles: true,
        cancelable: true,
      } as KeyboardEventInit),
    );
  }
};

const typeInto = (el: HTMLInputElement, text: string) => {
  setNativeValue(el, text);
  el.setSelectionRange(text.length, text.length);
  el.dispatchEvent(new Event('input', { bubbles: true }));
};

/** "/announce Text" -> ["/announce", "Text"] */
const COMMAND = /^(\/[a-z]+)\s+([\s\S]+)$/i;

export default defineContentScript({
  matches: ['https://www.whatnot.com/*/live/*'],
  main() {
    const pageUrl = location.href;

    let messages: string[] = [];
    let intervalMs = 120_000;
    let repeat = true;
    let random = false;
    let index = 0;
    let nextAt = 0;
    let deadline = 0;
    let sending = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    let note = '';

    const input = () => document.querySelector<HTMLInputElement>(CHAT_INPUT);
    const badge = (on: boolean) =>
      browser.runtime.sendMessage({ type: 'badge', on }).catch(() => {});

    /**
     * Whatnot erkennt /-Befehle beim Tippen, nicht beim Absenden: die
     * Viewer-Seite liest (value, selectionStart) aus dem change-Event, das
     * Dashboard bestätigt den Befehl per Enter aus einer Auswahlliste. Ohne
     * Fokus, Cursor am Ende und Enter landet "/announce" als sichtbarer Text
     * im Chat statt als Announcement.
     */
    async function send(text: string) {
      const el = input();
      const form = el?.closest('form');
      if (!el || !form) {
        note = 'Chat-Eingabe nicht gefunden';
        return false;
      }

      el.focus();
      const parts = text.match(COMMAND);
      if (parts) {
        // Den Befehl allein eintippen und Whatnot Zeit lassen: die Viewer-Seite
        // nimmt ihn dann aus dem Feld und zeigt ihn als Chip. Mit der ganzen
        // Zeile auf einmal erkennt sie ihn nicht und postet "/announce" als Text.
        typeInto(el, parts[1]!);
        await sleep(SETTLE_MS);

        // Bleibt der Befehl stehen, ist es das Dashboard: dort wird er aus
        // einer Vorschlagsliste mit Tab übernommen.
        if (el.value !== '') {
          pressKey(el, 'Tab', 9);
          await sleep(COMMIT_MS);
        }
        const kept = el.value.trimEnd();
        typeInto(el, kept ? `${kept} ${parts[2]}` : parts[2]!);
      } else {
        typeInto(el, text);
      }
      await sleep(SETTLE_MS);

      pressKey(el, 'Enter', 13);
      await sleep(COMMIT_MS);

      // Das Dashboard verbraucht das Enter für die Befehlsauswahl und sendet
      // noch nicht; die Viewer-Seite ist hier schon durch.
      if (el.value !== '') form.requestSubmit();
      note = '';
      return true;
    }

    function schedule() {
      const jittered = intervalMs * (1 + (Math.random() * 2 - 1) * JITTER);
      nextAt = Date.now() + Math.max(MIN_GAP_MS, jittered);
    }

    function stop(reason: string) {
      if (!timer) return;
      clearInterval(timer);
      timer = undefined;
      note = reason;
      badge(false);
    }

    function tick() {
      // Harte Abbruchbedingung: SPA-Navigation oder Chat weg.
      // Ein Raid am Showende wechselt die URL — das beendet die Rotation hier.
      const el = input();
      if (location.href !== pageUrl || !el) return stop('Seite verlassen');
      if (deadline && Date.now() >= deadline) return stop('Laufzeitlimit erreicht');
      if (sending || Date.now() < nextAt) return;

      // Angefangener Entwurf im Chatfeld: nicht überschreiben, später nochmal.
      if (el.value !== '') {
        nextAt = Date.now() + DRAFT_RETRY_MS;
        return;
      }

      sending = true;
      void send(messages[index]!).finally(() => {
        sending = false;
      });

      if (random) {
        // Zufällig, aber nie zweimal dieselbe hintereinander.
        index =
          messages.length < 2
            ? 0
            : (index + 1 + Math.floor(Math.random() * (messages.length - 1))) %
              messages.length;
      } else {
        index += 1;
        if (index >= messages.length) {
          if (!repeat) return stop('Durchlauf beendet');
          index = 0;
        }
      }
      schedule();
    }

    interface StartPayload {
      messages: string[];
      intervalMs: number;
      maxMs: number;
      repeat: boolean;
      random: boolean;
    }

    function start(p: StartPayload) {
      stop('');
      if (!p.messages.length) {
        note = 'Keine Nachrichten';
        return;
      }
      messages = p.messages;
      intervalMs = p.intervalMs;
      repeat = p.repeat;
      random = p.random;
      index = p.random ? Math.floor(Math.random() * p.messages.length) : 0;
      deadline = p.maxMs ? Date.now() + p.maxMs : 0;
      nextAt = 0;
      note = '';
      timer = setInterval(tick, 500);
      badge(true);
      tick();
    }

    /** Änderungen im Popup greifen sofort, ohne die Rotation neu zu starten. */
    function update(p: StartPayload) {
      if (!timer) return;
      if (!p.messages.length) return stop('Keine Nachrichten');
      messages = p.messages;
      if (index >= messages.length) index = 0;
      repeat = p.repeat;
      random = p.random;
      if (p.intervalMs !== intervalMs) {
        intervalMs = p.intervalMs;
        schedule(); // neuer Abstand gilt ab jetzt, nicht erst nach der nächsten
      }
    }

    // Sofort beenden, sobald die Seite verlassen wird.
    addEventListener('pagehide', () => stop('Seite verlassen'));
    // ponytail: Navigation API deckt SPA-Routing in Chrome ab, tick() ist der Fallback.
    (window as any).navigation?.addEventListener('navigate', (e: any) => {
      if (e?.destination?.url !== pageUrl) stop('Seite verlassen');
    });

    // Chat-Optik läuft unabhängig von der Rotation und hört direkt auf storage,
    // damit das Popup dafür keine Nachricht schicken muss.
    const skin = applyChatSkin();
    let skinOn = false;
    const setSkin = (on: boolean) => {
      if (on === skinOn) return;
      skinOn = on;
      on ? skin.on() : skin.off();
    };
    browser.storage.local.get({ skin: true }).then((s) => setSkin(s.skin !== false));
    browser.storage.onChanged.addListener((changes: any, area: string) => {
      if (area === 'local' && changes.skin) setSkin(changes.skin.newValue !== false);
    });

    const state = () => ({
      running: !!timer,
      index,
      total: messages.length,
      nextIn: timer ? Math.max(0, nextAt - Date.now()) : 0,
      endsIn: timer && deadline ? Math.max(0, deadline - Date.now()) : 0,
      nextText: timer ? messages[index] : '',
      seller: !!document.querySelector(
        'input[data-wn-action="seller_live.chat.input"]',
      ),
      note,
    });

    browser.runtime.onMessage.addListener((msg: any, _sender: any, respond: any) => {
      if (msg?.type === 'start') start(msg);
      if (msg?.type === 'toggle') (timer ? stop('gestoppt') : start(msg));
      if (msg?.type === 'update') update(msg);
      if (msg?.type === 'stop') stop('gestoppt');
      if (msg?.type === 'sendOne') void send(msg.text);
      respond(state());
      return true;
    });
  },
});
