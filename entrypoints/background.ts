import { browser } from '#imports';
import { loadSettings, startPayload } from '@/utils/settings';

const ACCENT = '#f18344';

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((msg: any, sender: any) => {
    const tabId = sender?.tab?.id;
    if (msg?.type !== 'badge' || tabId == null) return;
    browser.action.setBadgeText({ tabId, text: msg.on ? 'ON' : '' });
    browser.action.setBadgeBackgroundColor({ tabId, color: ACCENT });
    browser.action.setBadgeTextColor?.({ tabId, color: '#291105' });
  });

  // Seitenwechsel killt die Rotation — das Badge darf nicht stehenbleiben.
  browser.tabs.onUpdated.addListener((tabId, info) => {
    if (info.status === 'loading') browser.action.setBadgeText({ tabId, text: '' });
  });

  browser.commands.onCommand.addListener(async (command) => {
    if (command !== 'toggle-rotation') return;
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab?.id == null) return;
    try {
      await browser.tabs.sendMessage(tab.id, {
        type: 'toggle',
        ...startPayload(await loadSettings()),
      });
    } catch {
      // Kein Content-Script im Tab: nichts zu togglen.
    }
  });
});
