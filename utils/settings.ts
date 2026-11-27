import { browser } from '#imports';

export interface Settings {
  text: string;
  intervalMin: number;
  /** Not-Aus: Rotation stoppt nach so vielen Minuten. 0 = kein Limit. */
  maxMin: number;
  repeat: boolean;
  random: boolean;
  /** Lesbarkeits-Anpassungen im Whatnot-Chat. */
  skin: boolean;
}

export const DEFAULTS: Settings = {
  text: '',
  intervalMin: 2,
  maxMin: 60,
  repeat: true,
  random: false,
  skin: true,
};

/** Eine Nachricht pro Zeile; Leerzeilen fallen raus. */
export const parse = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

export async function loadSettings(): Promise<Settings> {
  return (await browser.storage.local.get(DEFAULTS)) as Settings;
}

/** Was das Content-Script zum Starten braucht — aus Popup und Tastenkürzel gleich. */
export const startPayload = (s: Settings) => ({
  messages: parse(s.text),
  intervalMs: Math.max(0.25, Number(s.intervalMin) || 2) * 60_000,
  maxMs: Math.max(0, Number(s.maxMin) || 0) * 60_000,
  repeat: s.repeat !== false,
  random: s.random === true,
});
