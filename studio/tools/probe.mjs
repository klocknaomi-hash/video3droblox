// Rend quelques frames choisies d'un épisode (vérification rapide) et les assemble en planche.
//   node tools/probe.mjs <ep> <dossier> <largeur> n1 n2 n3 …   (n = numéro de frame, ou « mid » = milieu de chaque plan)
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
const [ep, dir, w, ...ns] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const p = await browser.newPage();
p.on('pageerror', (e) => console.log('[erreur]', e.message));
p.on('console', (m) => { if (m.type() === 'error') console.log('[console]', m.text()); });
await p.goto('file://' + resolve('film.html') + '?w=' + w + '&ep=' + ep, { timeout: 600000 });
await p.waitForFunction('window.READY === true', null, { timeout: 300000 });
let list = ns.includes('mid') ? await p.evaluate(() => window.SHOTS_MID(0.6)) : ns.map(Number);
for (const n of list) {
  const data = await p.evaluate((n) => window.renderFrame(n), n);
  if (data) writeFileSync(join(dir, String(n).padStart(5, '0') + '.jpg'), Buffer.from(data.split(',')[1], 'base64'));
}
console.log('frames', list.join(' '));
await browser.close();
