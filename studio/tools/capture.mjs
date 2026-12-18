// Rend une page du studio dans Chromium sans écran et enregistre l'image produite.
//   node tools/capture.mjs <page.html> <sortie.png> [query]
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const [page = 'turnaround.html', out = 'out.png', query = ''] = process.argv.slice(2);
const browser = await chromium.launch({
  executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'],
});
const p = await browser.newPage();
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
p.on('pageerror', (e) => console.log('[erreur]', e.message));
await p.goto('file://' + resolve(page) + (query ? '?' + query : ''), { timeout: 600000 });
await p.waitForFunction('window.DONE === true', null, { timeout: 600000 });
const data = await p.evaluate('window.SHEET');
writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
console.log('écrit', out);
await browser.close();
