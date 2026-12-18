// Rend les frames [from, to) d'un épisode dans un dossier, avec plusieurs navigateurs en parallèle.
//   node tools/render_film.mjs <from> <to> <dossier> [workers=2] [largeur=1080]
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';

const [from = 0, to = 30, dir = 'out/frames', workers = 2, w = 1080] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const F = +from, T = +to, N = +workers;
const chunk = Math.ceil((T - F) / N);
const t0 = Date.now();
await Promise.all([...Array(N)].map(async (_, k) => {
  const a = F + k * chunk, b = Math.min(T, a + chunk);
  if (a >= b) return;
  const browser = await chromium.launch({
    executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'],
  });
  const p = await browser.newPage();
  p.on('pageerror', (e) => console.log('[erreur]', e.message));
  await p.goto('file://' + resolve('film.html') + '?w=' + w + (process.env.EP ? '&ep=' + process.env.EP : ''));
  await p.waitForFunction('window.READY === true', null, { timeout: 120000 });
  for (let n = a; n < b; n++) {
    const f = join(dir, String(n).padStart(5, '0') + '.jpg');
    if (existsSync(f)) continue;
    const data = await p.evaluate((n) => window.renderFrame(n), n);
    if (!data) break;
    writeFileSync(f, Buffer.from(data.split(',')[1], 'base64'));
    if (n % 30 === 0) console.log(`frame ${n} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
  await browser.close();
}));
console.log('fini en', ((Date.now() - t0) / 1000).toFixed(0), 's');
