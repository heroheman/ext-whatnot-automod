import { defineConfig } from 'wxt';

export default defineConfig({
  manifest: {
    name: 'Whatnot Automod',
    description:
      'Rotierende Mod-Nachrichten (/announce, /hide) in Whatnot-Livestreams.',
    permissions: ['storage'],
    commands: {
      'toggle-rotation': {
        suggested_key: { default: 'Alt+Shift+W' },
        description: 'Rotation starten oder stoppen',
      },
    },
  },
});
