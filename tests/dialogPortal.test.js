import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('garden commerce dialogs escape the animated route through a body portal', async () => {
  const source = await readFile(new URL('../src/components/GardenCommercePages.jsx', import.meta.url), 'utf8');
  assert.match(source, /import \{ createPortal \} from 'react-dom'/);
  assert.match(source, /createPortal\(children,document\.body\)/);
  assert.ok((source.match(/<DashboardPortal><AnimatePresence>/g) || []).length >= 3);
});

test('garden dialogs are bounded to the dynamic viewport', async () => {
  const css = await readFile(new URL('../src/styles/dashboard-garden-fitness.css', import.meta.url), 'utf8');
  assert.match(css, /height:\s*100dvh/);
  assert.match(css, /z-index:\s*3000/);
  assert.match(css, /@media \(max-height: 760px\)/);
});
