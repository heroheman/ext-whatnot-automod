import './style.css';
import { browser } from '#imports';
import { loadSettings, parse, startPayload, type Settings } from '@/utils/settings';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const msgsEl = $<HTMLTextAreaElement>('msgs');
const intervalEl = $<HTMLInputElement>('interval');
const repeatEl = $<HTMLInputElement>('repeat');
const randomEl = $<HTMLInputElement>('random');
const maxrunEl = $<HTMLInputElement>('maxrun');
const skinEl = $<HTMLInputElement>('skin');
const toggleEl = $<HTMLButtonElement>('toggle');
const statusEl = $('status');
const listEl = $('list');
const paletteEl = $('palette');
const liveEl = $('live');
const countdownEl = $('countdown');
const positionEl = $('position');
const nextTextEl = $('nextText');
const countEl = $('count');
const scopeEl = $('scope');
const blockedEl = $('blocked');

let tabId: number | undefined;
let offline = false;

async function call(msg: unknown): Promise<any | null> {
  if (tabId == null) return null;
  try {
    return await browser.tabs.sendMessage(tabId, msg);
  } catch {
    return null;
  }
}

const mmss = (ms: number) => {
  const total = Math.ceil(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

const settings = (): Settings => ({
  text: msgsEl.value,
  intervalMin: Number(intervalEl.value),
  maxMin: Number(maxrunEl.value),
  repeat: repeatEl.checked,
  random: randomEl.checked,
  skin: skinEl.checked,
});

function buildRow(text: string, i: number) {
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'row';
  row.title = 'Jetzt senden';

  const idx = document.createElement('span');
  idx.className = 'idx';
  idx.textContent = String(i + 1);

  const txt = document.createElement('span');
  txt.className = 'txt';
  txt.textContent = text;

  const go = document.createElement('span');
  go.className = 'go';
  go.setAttribute('aria-hidden', 'true');
  go.textContent = '↵';

  row.append(idx, txt, go);
  row.onclick = async () => {
    row.classList.add('flash');
    setTimeout(() => row.classList.remove('flash'), 450);
    render(await call({ type: 'sendOne', text }));
  };
  return row;
}

function renderList() {
  const items = parse(msgsEl.value);
  countEl.textContent = items.length === 1 ? '1 Nachricht' : `${items.length} Nachrichten`;
  countEl.hidden = items.length === 0;
  paletteEl.hidden = items.length === 0;
  listEl.replaceChildren(...items.map(buildRow));
  toggleEl.disabled = offline || items.length === 0;
}

function render(state: any) {
  if (!state) return;
  const running = !!state.running;

  liveEl.hidden = !running;
  toggleEl.textContent = running ? 'Rotation stoppen' : 'Rotation starten';
  toggleEl.toggleAttribute('data-running', running);
  toggleEl.disabled = offline || (!running && parse(msgsEl.value).length === 0);
  // Nur das Not-Aus ist während des Laufs fix, alles andere greift sofort.
  maxrunEl.disabled = running;

  scopeEl.textContent = state.seller ? 'Eigene Show' : 'Fremde Show';
  scopeEl.dataset.own = state.seller ? 'yes' : 'no';

  if (running) {
    countdownEl.textContent = mmss(state.nextIn);
    positionEl.textContent = state.endsIn
      ? `· ${state.index + 1} von ${state.total} · Not-Aus in ${Math.ceil(state.endsIn / 60_000)} Min`
      : `· ${state.index + 1} von ${state.total}`;
    nextTextEl.textContent = state.nextText ?? '';
  }

  statusEl.textContent = running ? '' : (state.note ?? '');

  [...listEl.children].forEach((row, i) => {
    const isNext = running && i === state.index;
    row.toggleAttribute('data-next', isNext);
    isNext ? row.setAttribute('aria-current', 'true') : row.removeAttribute('aria-current');
  });
}

/** Läuft die Rotation gerade, übernimmt das Content-Script die Änderung sofort. */
const push = () => call({ type: 'update', ...startPayload(settings()) });

msgsEl.oninput = () => {
  browser.storage.local.set({ text: msgsEl.value });
  renderList();
  push();
};
intervalEl.onchange = () => {
  browser.storage.local.set({ intervalMin: Number(intervalEl.value) });
  push();
};
repeatEl.onchange = () => {
  browser.storage.local.set({ repeat: repeatEl.checked });
  push();
};
randomEl.onchange = () => {
  browser.storage.local.set({ random: randomEl.checked });
  push();
};
// Not-Aus greift erst beim nächsten Start, sonst wäre unklar, ab wann gezählt wird.
maxrunEl.onchange = () => browser.storage.local.set({ maxMin: Number(maxrunEl.value) });
skinEl.onchange = () => browser.storage.local.set({ skin: skinEl.checked });

toggleEl.onclick = async () => {
  const state = await call({ type: 'status' });
  if (state?.running) return render(await call({ type: 'stop' }));
  render(await call({ type: 'start', ...startPayload(settings()) }));
};

async function init() {
  const stored = await loadSettings();
  msgsEl.value = stored.text;
  intervalEl.value = String(stored.intervalMin);
  maxrunEl.value = String(stored.maxMin);
  repeatEl.checked = stored.repeat !== false;
  randomEl.checked = stored.random === true;
  skinEl.checked = stored.skin !== false;

  // ponytail: tab.url bräuchte in MV3 eine Host-Permission — der Ping ans
  // Content-Script beantwortet dieselbe Frage ohne zusätzliche Berechtigung.
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  tabId = tab?.id;
  const first = await call({ type: 'status' });

  offline = !first;
  renderList();

  if (!first) {
    document.body.toggleAttribute('data-offline', true);
    blockedEl.hidden = false;
    blockedEl.textContent =
      'Kein Whatnot-Stream in diesem Tab. Eingaben werden gespeichert; falls du doch auf einer Streamseite bist, lade sie einmal neu.';
    scopeEl.textContent = 'inaktiv';
    return;
  }

  render(first);
  setInterval(async () => render(await call({ type: 'status' })), 500);
}

init();
