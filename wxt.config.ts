import { defineConfig } from 'wxt';

export default defineConfig({
  // Sichtbarer Ordner statt .output: der gebaute Stand liegt im Repo, und
  // Finder blendet Punkt-Ordner im Datei-Dialog von Chrome aus.
  outDir: 'dist',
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
